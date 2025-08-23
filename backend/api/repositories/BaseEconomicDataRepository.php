<?php
/**
 * Base Economic Data Repository
 * Abstract base class providing common functionality for economic data repositories
 */

require_once __DIR__ . '/../database/DatabaseManager.php';
require_once __DIR__ . '/../models/EconomicData.php';
require_once __DIR__ . '/../models/DataValidator.php';
require_once __DIR__ . '/EconomicDataRepositoryInterface.php';

abstract class BaseEconomicDataRepository implements EconomicDataRepositoryInterface {
    
    protected $db;
    protected $tableName;
    protected $dataType;
    
    /**
     * Constructor
     * 
     * @param string $tableName Database table name
     * @param string $dataType Economic data type (e.g., "Core PPI", "Core CPI")
     */
    public function __construct($tableName, $dataType) {
        $this->db = DatabaseManager::getInstance();
        $this->tableName = $tableName;
        $this->dataType = $dataType;
    }
    
    /**
     * Find records by date range with pagination
     */
    public function findByDateRange($startDate, $endDate, $limit = 100, $offset = 0) {
        // Validate date range and pagination parameters
        $dateRange = DataValidator::validateDateRange($startDate, $endDate);
        $pagination = DataValidator::validatePagination($limit, $offset);
        
        $sql = "SELECT * FROM {$this->tableName} WHERE 1=1";
        $params = [];
        
        if (!is_null($dateRange['start_date'])) {
            $sql .= " AND release_date >= ?";
            $params[] = $dateRange['start_date'];
        }
        
        if (!is_null($dateRange['end_date'])) {
            $sql .= " AND release_date <= ?";
            $params[] = $dateRange['end_date'];
        }
        
        $sql .= " ORDER BY release_date DESC, time DESC";
        $sql .= " LIMIT ? OFFSET ?";
        $params[] = $pagination['limit'];
        $params[] = $pagination['offset'];
        
        try {
            $results = $this->db->fetchAll($sql, $params);
            return $this->mapResultsToObjects($results);
        } catch (Exception $e) {
            throw new Exception("Failed to fetch records by date range: " . $e->getMessage());
        }
    }
    
    /**
     * Find all records with pagination
     */
    public function findAll($limit = 100, $offset = 0) {
        $pagination = DataValidator::validatePagination($limit, $offset);
        
        $sql = "SELECT * FROM {$this->tableName} 
                ORDER BY release_date DESC, time DESC 
                LIMIT ? OFFSET ?";
        
        try {
            $results = $this->db->fetchAll($sql, [$pagination['limit'], $pagination['offset']]);
            return $this->mapResultsToObjects($results);
        } catch (Exception $e) {
            throw new Exception("Failed to fetch all records: " . $e->getMessage());
        }
    }
    
    /**
     * Create a new record
     */
    public function create($data) {
        if (!($data instanceof EconomicData)) {
            throw new InvalidArgumentException("Data must be an instance of EconomicData");
        }
        
        if (!$data->validate()) {
            throw new InvalidArgumentException("Invalid data: " . json_encode($data->getErrors()));
        }
        
        $insertData = $data->getInsertData();
        
        $sql = "INSERT INTO {$this->tableName} 
                (type, release_date, time, actual, forecast, previous, created_at, updated_at) 
                VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW())";
        
        $params = [
            $insertData['type'],
            $insertData['release_date'],
            $insertData['time'],
            $insertData['actual'],
            $insertData['forecast'],
            $insertData['previous']
        ];
        
        try {
            return $this->db->insert($sql, $params);
        } catch (Exception $e) {
            throw new Exception("Failed to create record: " . $e->getMessage());
        }
    }
    
    /**
     * Update an existing record
     */
    public function update($id, $data) {
        if (!($data instanceof EconomicData)) {
            throw new InvalidArgumentException("Data must be an instance of EconomicData");
        }
        
        if (!$data->validate()) {
            throw new InvalidArgumentException("Invalid data: " . json_encode($data->getErrors()));
        }
        
        $updateData = $data->getUpdateData();
        
        $sql = "UPDATE {$this->tableName} 
                SET type = ?, release_date = ?, time = ?, actual = ?, forecast = ?, previous = ?, updated_at = NOW()
                WHERE id = ?";
        
        $params = [
            $updateData['type'],
            $updateData['release_date'],
            $updateData['time'],
            $updateData['actual'],
            $updateData['forecast'],
            $updateData['previous'],
            $id
        ];
        
        try {
            $stmt = $this->db->execute($sql, $params);
            return $stmt->rowCount() > 0;
        } catch (Exception $e) {
            throw new Exception("Failed to update record: " . $e->getMessage());
        }
    }
    
    /**
     * Delete a record
     */
    public function delete($id) {
        $sql = "DELETE FROM {$this->tableName} WHERE id = ?";
        
        try {
            $stmt = $this->db->execute($sql, [$id]);
            return $stmt->rowCount() > 0;
        } catch (Exception $e) {
            throw new Exception("Failed to delete record: " . $e->getMessage());
        }
    }
    
    /**
     * Check if a record exists for given date and type
     */
    public function exists($releaseDate, $type) {
        $sql = "SELECT COUNT(*) FROM {$this->tableName} WHERE release_date = ? AND type = ?";
        
        try {
            $count = $this->db->fetchColumn($sql, [$releaseDate, $type]);
            return $count > 0;
        } catch (Exception $e) {
            throw new Exception("Failed to check record existence: " . $e->getMessage());
        }
    }
    
    /**
     * Find a record by ID
     */
    public function findById($id) {
        $sql = "SELECT * FROM {$this->tableName} WHERE id = ?";
        
        try {
            $result = $this->db->fetchOne($sql, [$id]);
            return $result ? EconomicData::createFromArray($result) : null;
        } catch (Exception $e) {
            throw new Exception("Failed to find record by ID: " . $e->getMessage());
        }
    }
    
    /**
     * Count total records
     */
    public function count($startDate = null, $endDate = null) {
        $sql = "SELECT COUNT(*) FROM {$this->tableName} WHERE 1=1";
        $params = [];
        
        if (!is_null($startDate)) {
            $dateRange = DataValidator::validateDateRange($startDate, $endDate);
            
            if (!is_null($dateRange['start_date'])) {
                $sql .= " AND release_date >= ?";
                $params[] = $dateRange['start_date'];
            }
            
            if (!is_null($dateRange['end_date'])) {
                $sql .= " AND release_date <= ?";
                $params[] = $dateRange['end_date'];
            }
        }
        
        try {
            return (int)$this->db->fetchColumn($sql, $params);
        } catch (Exception $e) {
            throw new Exception("Failed to count records: " . $e->getMessage());
        }
    }
    
    /**
     * Find records by type with pagination
     */
    public function findByType($type, $limit = 100, $offset = 0) {
        $pagination = DataValidator::validatePagination($limit, $offset);
        
        $sql = "SELECT * FROM {$this->tableName} 
                WHERE type = ? 
                ORDER BY release_date DESC, time DESC 
                LIMIT ? OFFSET ?";
        
        try {
            $results = $this->db->fetchAll($sql, [$type, $pagination['limit'], $pagination['offset']]);
            return $this->mapResultsToObjects($results);
        } catch (Exception $e) {
            throw new Exception("Failed to fetch records by type: " . $e->getMessage());
        }
    }
    
    /**
     * Get the most recent record
     */
    public function findMostRecent() {
        $sql = "SELECT * FROM {$this->tableName} 
                ORDER BY release_date DESC, time DESC 
                LIMIT 1";
        
        try {
            $result = $this->db->fetchOne($sql);
            return $result ? EconomicData::createFromArray($result) : null;
        } catch (Exception $e) {
            throw new Exception("Failed to find most recent record: " . $e->getMessage());
        }
    }
    
    /**
     * Get records for a specific date
     */
    public function findByDate($date) {
        $dateRange = DataValidator::validateDateRange($date, null);
        
        $sql = "SELECT * FROM {$this->tableName} 
                WHERE release_date = ? 
                ORDER BY time DESC";
        
        try {
            $results = $this->db->fetchAll($sql, [$dateRange['start_date']]);
            return $this->mapResultsToObjects($results);
        } catch (Exception $e) {
            throw new Exception("Failed to fetch records by date: " . $e->getMessage());
        }
    }
    
    /**
     * Upsert (insert or update) a record based on release date and type
     * 
     * @param EconomicData $data Economic data object
     * @return array Result with 'action' (created/updated) and 'id'
     */
    public function upsert($data) {
        if (!($data instanceof EconomicData)) {
            throw new InvalidArgumentException("Data must be an instance of EconomicData");
        }
        
        if (!$data->validate()) {
            throw new InvalidArgumentException("Invalid data: " . json_encode($data->getErrors()));
        }
        
        // Check if record exists
        $existingRecord = $this->findByReleaseDate($data->releaseDate, $data->type);
        
        if ($existingRecord) {
            // Update existing record
            $success = $this->update($existingRecord->id, $data);
            return [
                'action' => 'updated',
                'id' => $existingRecord->id,
                'success' => $success
            ];
        } else {
            // Create new record
            $id = $this->create($data);
            return [
                'action' => 'created',
                'id' => $id,
                'success' => true
            ];
        }
    }
    
    /**
     * Find record by release date and type
     */
    protected function findByReleaseDate($releaseDate, $type) {
        $sql = "SELECT * FROM {$this->tableName} WHERE release_date = ? AND type = ? LIMIT 1";
        
        try {
            $result = $this->db->fetchOne($sql, [$releaseDate, $type]);
            return $result ? EconomicData::createFromArray($result) : null;
        } catch (Exception $e) {
            throw new Exception("Failed to find record by release date: " . $e->getMessage());
        }
    }
    
    /**
     * Map database results to EconomicData objects
     */
    protected function mapResultsToObjects($results) {
        $objects = [];
        foreach ($results as $result) {
            $objects[] = EconomicData::createFromArray($result);
        }
        return $objects;
    }
    
    /**
     * Get table name
     */
    public function getTableName() {
        return $this->tableName;
    }
    
    /**
     * Get data type
     */
    public function getDataType() {
        return $this->dataType;
    }
}