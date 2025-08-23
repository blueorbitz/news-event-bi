<?php
/**
 * Economic Data Repository Interface
 * Defines CRUD operations for economic data repositories
 * Supports date range filtering and pagination
 */

interface EconomicDataRepositoryInterface {
    
    /**
     * Find records by date range with pagination
     * 
     * @param string|null $startDate Start date in YYYY-MM-DD format
     * @param string|null $endDate End date in YYYY-MM-DD format
     * @param int $limit Maximum number of records to return
     * @param int $offset Number of records to skip
     * @return array Array of EconomicData objects
     */
    public function findByDateRange($startDate, $endDate, $limit = 100, $offset = 0);
    
    /**
     * Find all records with pagination
     * 
     * @param int $limit Maximum number of records to return
     * @param int $offset Number of records to skip
     * @return array Array of EconomicData objects
     */
    public function findAll($limit = 100, $offset = 0);
    
    /**
     * Create a new record
     * 
     * @param EconomicData $data Economic data object to create
     * @return int The ID of the created record
     */
    public function create($data);
    
    /**
     * Update an existing record
     * 
     * @param int $id Record ID to update
     * @param EconomicData $data Economic data object with updated values
     * @return bool True if update was successful
     */
    public function update($id, $data);
    
    /**
     * Delete a record
     * 
     * @param int $id Record ID to delete
     * @return bool True if deletion was successful
     */
    public function delete($id);
    
    /**
     * Check if a record exists for given date and type
     * 
     * @param string $releaseDate Release date in YYYY-MM-DD format
     * @param string $type Economic data type
     * @return bool True if record exists
     */
    public function exists($releaseDate, $type);
    
    /**
     * Find a record by ID
     * 
     * @param int $id Record ID
     * @return EconomicData|null Economic data object or null if not found
     */
    public function findById($id);
    
    /**
     * Count total records
     * 
     * @param string|null $startDate Optional start date filter
     * @param string|null $endDate Optional end date filter
     * @return int Total number of records
     */
    public function count($startDate = null, $endDate = null);
    
    /**
     * Find records by type with pagination
     * 
     * @param string $type Economic data type
     * @param int $limit Maximum number of records to return
     * @param int $offset Number of records to skip
     * @return array Array of EconomicData objects
     */
    public function findByType($type, $limit = 100, $offset = 0);
    
    /**
     * Get the most recent record
     * 
     * @return EconomicData|null Most recent economic data record or null
     */
    public function findMostRecent();
    
    /**
     * Get records for a specific date
     * 
     * @param string $date Date in YYYY-MM-DD format
     * @return array Array of EconomicData objects
     */
    public function findByDate($date);
}