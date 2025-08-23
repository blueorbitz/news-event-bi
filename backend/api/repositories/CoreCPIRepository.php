<?php
/**
 * Core CPI Repository
 * Handles database operations for Core CPI (Consumer Price Index) data
 * Uses prepared statements for security and performance
 */

require_once __DIR__ . '/BaseEconomicDataRepository.php';

class CoreCPIRepository extends BaseEconomicDataRepository {
    
    /**
     * Constructor
     */
    public function __construct() {
        parent::__construct('core_cpi_data', 'Core CPI');
    }
    
    /**
     * Find Core CPI records by month and year
     * 
     * @param int $year Year (e.g., 2024)
     * @param int $month Month (1-12)
     * @param int $limit Maximum number of records to return
     * @param int $offset Number of records to skip
     * @return array Array of EconomicData objects
     */
    public function findByMonth($year, $month, $limit = 100, $offset = 0) {
        $pagination = DataValidator::validatePagination($limit, $offset);
        
        // Validate year and month
        if (!is_numeric($year) || $year < 1900 || $year > 2100) {
            throw new InvalidArgumentException("Invalid year: must be between 1900 and 2100");
        }
        
        if (!is_numeric($month) || $month < 1 || $month > 12) {
            throw new InvalidArgumentException("Invalid month: must be between 1 and 12");
        }
        
        $sql = "SELECT * FROM {$this->tableName} 
                WHERE YEAR(release_date) = ? AND MONTH(release_date) = ?
                ORDER BY release_date DESC, time DESC 
                LIMIT ? OFFSET ?";
        
        try {
            $results = $this->db->fetchAll($sql, [$year, $month, $pagination['limit'], $pagination['offset']]);
            return $this->mapResultsToObjects($results);
        } catch (Exception $e) {
            throw new Exception("Failed to fetch Core CPI records by month: " . $e->getMessage());
        }
    }
    
    /**
     * Find Core CPI records by year
     * 
     * @param int $year Year (e.g., 2024)
     * @param int $limit Maximum number of records to return
     * @param int $offset Number of records to skip
     * @return array Array of EconomicData objects
     */
    public function findByYear($year, $limit = 100, $offset = 0) {
        $pagination = DataValidator::validatePagination($limit, $offset);
        
        // Validate year
        if (!is_numeric($year) || $year < 1900 || $year > 2100) {
            throw new InvalidArgumentException("Invalid year: must be between 1900 and 2100");
        }
        
        $sql = "SELECT * FROM {$this->tableName} 
                WHERE YEAR(release_date) = ?
                ORDER BY release_date DESC, time DESC 
                LIMIT ? OFFSET ?";
        
        try {
            $results = $this->db->fetchAll($sql, [$year, $pagination['limit'], $pagination['offset']]);
            return $this->mapResultsToObjects($results);
        } catch (Exception $e) {
            throw new Exception("Failed to fetch Core CPI records by year: " . $e->getMessage());
        }
    }
    
    /**
     * Get Core CPI statistics for a date range
     * 
     * @param string|null $startDate Start date in YYYY-MM-DD format
     * @param string|null $endDate End date in YYYY-MM-DD format
     * @return array Statistics including min, max, avg, count
     */
    public function getStatistics($startDate = null, $endDate = null) {
        $sql = "SELECT 
                    COUNT(*) as total_records,
                    MIN(actual) as min_actual,
                    MAX(actual) as max_actual,
                    AVG(actual) as avg_actual,
                    MIN(forecast) as min_forecast,
                    MAX(forecast) as max_forecast,
                    AVG(forecast) as avg_forecast,
                    MIN(previous) as min_previous,
                    MAX(previous) as max_previous,
                    AVG(previous) as avg_previous,
                    MIN(release_date) as earliest_date,
                    MAX(release_date) as latest_date
                FROM {$this->tableName} WHERE 1=1";
        
        $params = [];
        
        if (!is_null($startDate) || !is_null($endDate)) {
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
            $result = $this->db->fetchOne($sql, $params);
            
            // Convert numeric strings to appropriate types
            return [
                'total_records' => (int)$result['total_records'],
                'actual' => [
                    'min' => $result['min_actual'] ? (float)$result['min_actual'] : null,
                    'max' => $result['max_actual'] ? (float)$result['max_actual'] : null,
                    'avg' => $result['avg_actual'] ? round((float)$result['avg_actual'], 2) : null
                ],
                'forecast' => [
                    'min' => $result['min_forecast'] ? (float)$result['min_forecast'] : null,
                    'max' => $result['max_forecast'] ? (float)$result['max_forecast'] : null,
                    'avg' => $result['avg_forecast'] ? round((float)$result['avg_forecast'], 2) : null
                ],
                'previous' => [
                    'min' => $result['min_previous'] ? (float)$result['min_previous'] : null,
                    'max' => $result['max_previous'] ? (float)$result['max_previous'] : null,
                    'avg' => $result['avg_previous'] ? round((float)$result['avg_previous'], 2) : null
                ],
                'date_range' => [
                    'earliest' => $result['earliest_date'],
                    'latest' => $result['latest_date']
                ]
            ];
        } catch (Exception $e) {
            throw new Exception("Failed to get Core CPI statistics: " . $e->getMessage());
        }
    }
    
    /**
     * Find records where actual value differs significantly from forecast
     * 
     * @param float $threshold Minimum difference threshold (absolute value)
     * @param int $limit Maximum number of records to return
     * @param int $offset Number of records to skip
     * @return array Array of EconomicData objects with significant differences
     */
    public function findSignificantDeviations($threshold = 0.1, $limit = 100, $offset = 0) {
        $pagination = DataValidator::validatePagination($limit, $offset);
        
        if (!is_numeric($threshold) || $threshold < 0) {
            throw new InvalidArgumentException("Threshold must be a non-negative number");
        }
        
        $sql = "SELECT * FROM {$this->tableName} 
                WHERE actual IS NOT NULL 
                AND forecast IS NOT NULL 
                AND ABS(actual - forecast) >= ?
                ORDER BY ABS(actual - forecast) DESC, release_date DESC 
                LIMIT ? OFFSET ?";
        
        try {
            $results = $this->db->fetchAll($sql, [$threshold, $pagination['limit'], $pagination['offset']]);
            return $this->mapResultsToObjects($results);
        } catch (Exception $e) {
            throw new Exception("Failed to find significant deviations: " . $e->getMessage());
        }
    }
    
    /**
     * Get monthly averages for a year
     * 
     * @param int $year Year (e.g., 2024)
     * @return array Monthly averages with month names as keys
     */
    public function getMonthlyAverages($year) {
        if (!is_numeric($year) || $year < 1900 || $year > 2100) {
            throw new InvalidArgumentException("Invalid year: must be between 1900 and 2100");
        }
        
        $sql = "SELECT 
                    MONTH(release_date) as month,
                    MONTHNAME(release_date) as month_name,
                    COUNT(*) as record_count,
                    AVG(actual) as avg_actual,
                    AVG(forecast) as avg_forecast,
                    AVG(previous) as avg_previous
                FROM {$this->tableName} 
                WHERE YEAR(release_date) = ?
                GROUP BY MONTH(release_date), MONTHNAME(release_date)
                ORDER BY MONTH(release_date)";
        
        try {
            $results = $this->db->fetchAll($sql, [$year]);
            
            $monthlyData = [];
            foreach ($results as $result) {
                $monthlyData[$result['month_name']] = [
                    'month' => (int)$result['month'],
                    'record_count' => (int)$result['record_count'],
                    'avg_actual' => $result['avg_actual'] ? round((float)$result['avg_actual'], 2) : null,
                    'avg_forecast' => $result['avg_forecast'] ? round((float)$result['avg_forecast'], 2) : null,
                    'avg_previous' => $result['avg_previous'] ? round((float)$result['avg_previous'], 2) : null
                ];
            }
            
            return $monthlyData;
        } catch (Exception $e) {
            throw new Exception("Failed to get monthly averages: " . $e->getMessage());
        }
    }
    
    /**
     * Compare Core CPI trends with inflation targets
     * 
     * @param float $targetRate Target inflation rate (e.g., 2.0 for 2%)
     * @param string|null $startDate Start date in YYYY-MM-DD format
     * @param string|null $endDate End date in YYYY-MM-DD format
     * @return array Analysis of CPI vs target rate
     */
    public function compareWithInflationTarget($targetRate = 2.0, $startDate = null, $endDate = null) {
        if (!is_numeric($targetRate)) {
            throw new InvalidArgumentException("Target rate must be numeric");
        }
        
        $sql = "SELECT 
                    release_date,
                    actual,
                    forecast,
                    previous,
                    (actual - ?) as deviation_from_target,
                    CASE 
                        WHEN actual > ? THEN 'above_target'
                        WHEN actual < ? THEN 'below_target'
                        ELSE 'at_target'
                    END as target_comparison
                FROM {$this->tableName} 
                WHERE actual IS NOT NULL AND 1=1";
        
        $params = [$targetRate, $targetRate, $targetRate];
        
        if (!is_null($startDate) || !is_null($endDate)) {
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
        
        $sql .= " ORDER BY release_date DESC";
        
        try {
            $results = $this->db->fetchAll($sql, $params);
            
            $analysis = [
                'target_rate' => $targetRate,
                'total_records' => count($results),
                'above_target' => 0,
                'below_target' => 0,
                'at_target' => 0,
                'avg_deviation' => 0,
                'max_deviation' => null,
                'min_deviation' => null,
                'records' => []
            ];
            
            $deviations = [];
            
            foreach ($results as $result) {
                $deviation = (float)$result['deviation_from_target'];
                $deviations[] = $deviation;
                
                switch ($result['target_comparison']) {
                    case 'above_target':
                        $analysis['above_target']++;
                        break;
                    case 'below_target':
                        $analysis['below_target']++;
                        break;
                    case 'at_target':
                        $analysis['at_target']++;
                        break;
                }
                
                $analysis['records'][] = [
                    'release_date' => $result['release_date'],
                    'actual' => (float)$result['actual'],
                    'forecast' => $result['forecast'] ? (float)$result['forecast'] : null,
                    'previous' => $result['previous'] ? (float)$result['previous'] : null,
                    'deviation_from_target' => round($deviation, 2),
                    'target_comparison' => $result['target_comparison']
                ];
            }
            
            if (!empty($deviations)) {
                $analysis['avg_deviation'] = round(array_sum($deviations) / count($deviations), 2);
                $analysis['max_deviation'] = round(max($deviations), 2);
                $analysis['min_deviation'] = round(min($deviations), 2);
            }
            
            return $analysis;
            
        } catch (Exception $e) {
            throw new Exception("Failed to compare with inflation target: " . $e->getMessage());
        }
    }
    
    /**
     * Bulk insert Core CPI records
     * 
     * @param array $records Array of EconomicData objects
     * @return array Result with success count and errors
     */
    public function bulkInsert($records) {
        if (!is_array($records)) {
            throw new InvalidArgumentException("Records must be an array");
        }
        
        $successCount = 0;
        $errors = [];
        
        $this->db->beginTransaction();
        
        try {
            foreach ($records as $index => $record) {
                try {
                    if (!($record instanceof EconomicData)) {
                        throw new InvalidArgumentException("Record must be an instance of EconomicData");
                    }
                    
                    // Ensure the record is Core CPI type
                    if ($record->type !== 'Core CPI') {
                        $record->type = 'Core CPI';
                    }
                    
                    $this->create($record);
                    $successCount++;
                } catch (Exception $e) {
                    $errors[$index] = $e->getMessage();
                }
            }
            
            $this->db->commit();
            
            return [
                'success_count' => $successCount,
                'error_count' => count($errors),
                'errors' => $errors,
                'total_processed' => count($records)
            ];
            
        } catch (Exception $e) {
            $this->db->rollback();
            throw new Exception("Bulk insert failed: " . $e->getMessage());
        }
    }
}