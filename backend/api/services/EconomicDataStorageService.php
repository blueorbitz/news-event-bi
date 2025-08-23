<?php
/**
 * EconomicDataStorageService class
 * Handles storage of scraped economic data with duplicate detection and validation
 * Integrates scraper with repositories to provide complete data storage solution
 */

require_once __DIR__ . '/../repositories/CorePPIRepository.php';
require_once __DIR__ . '/../repositories/CoreCPIRepository.php';
require_once __DIR__ . '/../models/EconomicData.php';
require_once __DIR__ . '/../models/DataValidator.php';
require_once __DIR__ . '/EconomicDataScraper.php';

class EconomicDataStorageService {
    
    private $corePPIRepository;
    private $coreCPIRepository;
    private $scraper;
    private $duplicateStrategy;
    private $validationStrict;
    
    // Duplicate handling strategies
    const DUPLICATE_SKIP = 'skip';
    const DUPLICATE_UPDATE = 'update';
    const DUPLICATE_ERROR = 'error';
    
    /**
     * Constructor
     * 
     * @param string $duplicateStrategy How to handle duplicates (skip, update, error)
     * @param bool $validationStrict Whether to use strict validation
     */
    public function __construct($duplicateStrategy = self::DUPLICATE_UPDATE, $validationStrict = true) {
        $this->corePPIRepository = new CorePPIRepository();
        $this->coreCPIRepository = new CoreCPIRepository();
        $this->scraper = new EconomicDataScraper();
        $this->duplicateStrategy = $duplicateStrategy;
        $this->validationStrict = $validationStrict;
    }
    
    /**
     * Store scraped Core PPI data
     * 
     * @param array|null $scrapedData Optional pre-scraped data, if null will scrape fresh data
     * @return array Storage result with statistics
     */
    public function storeCorePPIData($scrapedData = null) {
        try {
            // Get scraped data if not provided
            if ($scrapedData === null) {
                $scrapedData = $this->scraper->scrapeCorePPI();
            }
            
            return $this->storeDataArray($scrapedData, $this->corePPIRepository, 'Core PPI');
            
        } catch (Exception $e) {
            error_log("Error storing Core PPI data: " . $e->getMessage());
            throw new Exception("Failed to store Core PPI data: " . $e->getMessage());
        }
    }
    
    /**
     * Store scraped Core CPI data
     * 
     * @param array|null $scrapedData Optional pre-scraped data, if null will scrape fresh data
     * @return array Storage result with statistics
     */
    public function storeCoreCPIData($scrapedData = null) {
        try {
            // Get scraped data if not provided
            if ($scrapedData === null) {
                $scrapedData = $this->scraper->scrapeCoreCPI();
            }
            
            return $this->storeDataArray($scrapedData, $this->coreCPIRepository, 'Core CPI');
            
        } catch (Exception $e) {
            error_log("Error storing Core CPI data: " . $e->getMessage());
            throw new Exception("Failed to store Core CPI data: " . $e->getMessage());
        }
    }
    
    /**
     * Store both Core PPI and Core CPI data
     * 
     * @return array Combined storage results
     */
    public function storeAllEconomicData() {
        $results = [
            'core_ppi' => null,
            'core_cpi' => null,
            'total_processed' => 0,
            'total_created' => 0,
            'total_updated' => 0,
            'total_skipped' => 0,
            'total_errors' => 0,
            'errors' => []
        ];
        
        try {
            // Store Core PPI data
            $results['core_ppi'] = $this->storeCorePPIData();
            
            // Store Core CPI data
            $results['core_cpi'] = $this->storeCoreCPIData();
            
            // Calculate totals
            foreach (['core_ppi', 'core_cpi'] as $type) {
                if ($results[$type]) {
                    $results['total_processed'] += $results[$type]['total_processed'];
                    $results['total_created'] += $results[$type]['created_count'];
                    $results['total_updated'] += $results[$type]['updated_count'];
                    $results['total_skipped'] += $results[$type]['skipped_count'];
                    $results['total_errors'] += $results[$type]['error_count'];
                    
                    if (!empty($results[$type]['errors'])) {
                        $results['errors'][$type] = $results[$type]['errors'];
                    }
                }
            }
            
            return $results;
            
        } catch (Exception $e) {
            error_log("Error storing all economic data: " . $e->getMessage());
            $results['errors']['general'] = $e->getMessage();
            return $results;
        }
    }
    
    /**
     * Store array of economic data with duplicate handling
     * 
     * @param array $dataArray Array of EconomicData objects
     * @param BaseEconomicDataRepository $repository Repository to use for storage
     * @param string $dataType Data type for logging
     * @return array Storage statistics
     */
    private function storeDataArray($dataArray, $repository, $dataType) {
        $stats = [
            'data_type' => $dataType,
            'total_processed' => 0,
            'created_count' => 0,
            'updated_count' => 0,
            'skipped_count' => 0,
            'error_count' => 0,
            'validation_errors' => 0,
            'duplicate_handling_errors' => 0,
            'errors' => [],
            'processed_records' => []
        ];
        
        if (!is_array($dataArray) || empty($dataArray)) {
            return $stats;
        }
        
        foreach ($dataArray as $index => $economicData) {
            $stats['total_processed']++;
            
            try {
                // Validate data before storage
                $validationResult = $this->validateDataForStorage($economicData, $index);
                if (!$validationResult['valid']) {
                    $stats['validation_errors']++;
                    $stats['error_count']++;
                    $stats['errors'][$index] = $validationResult['errors'];
                    continue;
                }
                
                // Handle duplicate detection and storage
                $storageResult = $this->handleDataStorage($economicData, $repository, $index);
                
                // Update statistics based on storage result
                switch ($storageResult['action']) {
                    case 'created':
                        $stats['created_count']++;
                        break;
                    case 'updated':
                        $stats['updated_count']++;
                        break;
                    case 'skipped':
                        $stats['skipped_count']++;
                        break;
                    case 'error':
                        $stats['error_count']++;
                        if ($storageResult['error_type'] === 'duplicate_handling') {
                            $stats['duplicate_handling_errors']++;
                        }
                        $stats['errors'][$index] = $storageResult['error'];
                        break;
                }
                
                $stats['processed_records'][] = [
                    'index' => $index,
                    'action' => $storageResult['action'],
                    'id' => $storageResult['id'] ?? null,
                    'release_date' => $economicData->releaseDate,
                    'actual' => $economicData->actual,
                    'forecast' => $economicData->forecast,
                    'previous' => $economicData->previous
                ];
                
            } catch (Exception $e) {
                $stats['error_count']++;
                $stats['errors'][$index] = "Unexpected error: " . $e->getMessage();
                error_log("Unexpected error processing {$dataType} record {$index}: " . $e->getMessage());
            }
        }
        
        return $stats;
    }
    
    /**
     * Validate economic data before storage
     * 
     * @param EconomicData $economicData Data to validate
     * @param int $index Record index for error reporting
     * @return array Validation result
     */
    private function validateDataForStorage($economicData, $index) {
        $result = [
            'valid' => false,
            'errors' => []
        ];
        
        try {
            // Check if it's an EconomicData object
            if (!($economicData instanceof EconomicData)) {
                $result['errors'][] = "Record must be an instance of EconomicData";
                return $result;
            }
            
            // Validate using the model's validation method
            if (!$economicData->validate()) {
                $result['errors'] = array_merge($result['errors'], $economicData->getErrors());
            }
            
            // Additional business logic validation (always run, even if model validation failed)
            $businessValidation = $this->performBusinessValidation($economicData);
            if (!$businessValidation['valid']) {
                $result['errors'] = array_merge($result['errors'], $businessValidation['errors']);
            }
            
            // Only valid if both model and business validation passed
            $result['valid'] = empty($result['errors']);
            return $result;
            
        } catch (Exception $e) {
            $result['errors'][] = "Validation error: " . $e->getMessage();
            return $result;
        }
    }
    
    /**
     * Perform business logic validation
     * 
     * @param EconomicData $economicData Data to validate
     * @return array Validation result
     */
    private function performBusinessValidation($economicData) {
        $result = [
            'valid' => true,
            'errors' => []
        ];
        
        // Check if release date is not too far in the future
        $maxFutureDate = date('Y-m-d', strtotime('+1 year'));
        if ($economicData->releaseDate > $maxFutureDate) {
            $result['valid'] = false;
            $result['errors'][] = "Release date cannot be more than 1 year in the future";
        }
        
        // Check if release date is not too far in the past (reasonable historical limit)
        $minPastDate = date('Y-m-d', strtotime('-20 years'));
        if ($economicData->releaseDate < $minPastDate) {
            $result['valid'] = false;
            $result['errors'][] = "Release date cannot be more than 20 years in the past";
        }
        
        // Validate numeric ranges (reasonable economic indicator values)
        $numericFields = ['actual', 'forecast', 'previous'];
        foreach ($numericFields as $field) {
            if ($economicData->$field !== null) {
                // Check for reasonable economic indicator ranges (-50% to +50% typically)
                if ($economicData->$field < -50 || $economicData->$field > 50) {
                    $result['valid'] = false;
                    $result['errors'][] = "Value for {$field} ({$economicData->$field}) is outside reasonable range (-50 to +50)";
                }
            }
        }
        
        // Ensure at least one numeric value is present
        $hasNumericValue = false;
        foreach ($numericFields as $field) {
            if ($economicData->$field !== null) {
                $hasNumericValue = true;
                break;
            }
        }
        
        if (!$hasNumericValue) {
            $result['valid'] = false;
            $result['errors'][] = "At least one numeric value (actual, forecast, or previous) must be provided";
        }
        
        return $result;
    }
    
    /**
     * Handle data storage with duplicate detection
     * 
     * @param EconomicData $economicData Data to store
     * @param BaseEconomicDataRepository $repository Repository to use
     * @param int $index Record index for error reporting
     * @return array Storage result
     */
    private function handleDataStorage($economicData, $repository, $index) {
        try {
            // Check for existing record
            $existingRecord = $this->findExistingRecord($economicData, $repository);
            
            if ($existingRecord) {
                return $this->handleDuplicateRecord($economicData, $existingRecord, $repository, $index);
            } else {
                return $this->createNewRecord($economicData, $repository, $index);
            }
            
        } catch (Exception $e) {
            return [
                'action' => 'error',
                'error_type' => 'storage',
                'error' => "Storage error: " . $e->getMessage(),
                'id' => null
            ];
        }
    }
    
    /**
     * Find existing record for duplicate detection
     * 
     * @param EconomicData $economicData Data to check
     * @param BaseEconomicDataRepository $repository Repository to search
     * @return EconomicData|null Existing record or null
     */
    private function findExistingRecord($economicData, $repository) {
        try {
            // Look for records with same release date and type
            $existingRecords = $repository->findByDate($economicData->releaseDate);
            
            foreach ($existingRecords as $existing) {
                if ($existing->type === $economicData->type) {
                    return $existing;
                }
            }
            
            return null;
            
        } catch (Exception $e) {
            error_log("Error finding existing record: " . $e->getMessage());
            return null;
        }
    }
    
    /**
     * Handle duplicate record based on strategy
     * 
     * @param EconomicData $newData New data to store
     * @param EconomicData $existingRecord Existing record
     * @param BaseEconomicDataRepository $repository Repository to use
     * @param int $index Record index for error reporting
     * @return array Storage result
     */
    private function handleDuplicateRecord($newData, $existingRecord, $repository, $index) {
        switch ($this->duplicateStrategy) {
            case self::DUPLICATE_SKIP:
                return [
                    'action' => 'skipped',
                    'reason' => 'Duplicate record found, skipping as per strategy',
                    'id' => $existingRecord->id
                ];
                
            case self::DUPLICATE_UPDATE:
                try {
                    // Check if data has actually changed
                    if ($this->hasDataChanged($newData, $existingRecord)) {
                        $success = $repository->update($existingRecord->id, $newData);
                        if ($success) {
                            return [
                                'action' => 'updated',
                                'reason' => 'Duplicate record updated with new data',
                                'id' => $existingRecord->id
                            ];
                        } else {
                            return [
                                'action' => 'error',
                                'error_type' => 'duplicate_handling',
                                'error' => 'Failed to update existing record',
                                'id' => $existingRecord->id
                            ];
                        }
                    } else {
                        return [
                            'action' => 'skipped',
                            'reason' => 'Duplicate record found with identical data, no update needed',
                            'id' => $existingRecord->id
                        ];
                    }
                } catch (Exception $e) {
                    return [
                        'action' => 'error',
                        'error_type' => 'duplicate_handling',
                        'error' => 'Error updating duplicate record: ' . $e->getMessage(),
                        'id' => $existingRecord->id
                    ];
                }
                
            case self::DUPLICATE_ERROR:
                return [
                    'action' => 'error',
                    'error_type' => 'duplicate_handling',
                    'error' => 'Duplicate record found and strategy is set to error',
                    'id' => $existingRecord->id
                ];
                
            default:
                return [
                    'action' => 'error',
                    'error_type' => 'duplicate_handling',
                    'error' => 'Unknown duplicate handling strategy: ' . $this->duplicateStrategy,
                    'id' => $existingRecord->id
                ];
        }
    }
    
    /**
     * Create new record
     * 
     * @param EconomicData $economicData Data to store
     * @param BaseEconomicDataRepository $repository Repository to use
     * @param int $index Record index for error reporting
     * @return array Storage result
     */
    private function createNewRecord($economicData, $repository, $index) {
        try {
            $id = $repository->create($economicData);
            return [
                'action' => 'created',
                'reason' => 'New record created successfully',
                'id' => $id
            ];
        } catch (Exception $e) {
            return [
                'action' => 'error',
                'error_type' => 'creation',
                'error' => 'Error creating new record: ' . $e->getMessage(),
                'id' => null
            ];
        }
    }
    
    /**
     * Check if data has changed between new and existing records
     * 
     * @param EconomicData $newData New data
     * @param EconomicData $existingData Existing data
     * @return bool True if data has changed
     */
    private function hasDataChanged($newData, $existingData) {
        // Compare key fields that might change
        $fieldsToCompare = ['actual', 'forecast', 'previous', 'time'];
        
        foreach ($fieldsToCompare as $field) {
            if ($newData->$field !== $existingData->$field) {
                return true;
            }
        }
        
        return false;
    }
    
    /**
     * Store single economic data record
     * 
     * @param EconomicData $economicData Data to store
     * @param string $dataType Data type (Core PPI or Core CPI)
     * @return array Storage result
     */
    public function storeSingleRecord($economicData, $dataType) {
        $repository = $this->getRepositoryForDataType($dataType);
        
        if (!$repository) {
            throw new InvalidArgumentException("Invalid data type: {$dataType}");
        }
        
        return $this->storeDataArray([$economicData], $repository, $dataType);
    }
    
    /**
     * Get repository for data type
     * 
     * @param string $dataType Data type
     * @return BaseEconomicDataRepository|null Repository or null if invalid type
     */
    private function getRepositoryForDataType($dataType) {
        switch ($dataType) {
            case 'Core PPI':
                return $this->corePPIRepository;
            case 'Core CPI':
                return $this->coreCPIRepository;
            default:
                return null;
        }
    }
    
    /**
     * Set duplicate handling strategy
     * 
     * @param string $strategy Strategy (skip, update, error)
     */
    public function setDuplicateStrategy($strategy) {
        $validStrategies = [self::DUPLICATE_SKIP, self::DUPLICATE_UPDATE, self::DUPLICATE_ERROR];
        
        if (!in_array($strategy, $validStrategies)) {
            throw new InvalidArgumentException("Invalid duplicate strategy. Must be one of: " . implode(', ', $validStrategies));
        }
        
        $this->duplicateStrategy = $strategy;
    }
    
    /**
     * Get current duplicate handling strategy
     * 
     * @return string Current strategy
     */
    public function getDuplicateStrategy() {
        return $this->duplicateStrategy;
    }
    
    /**
     * Set validation strictness
     * 
     * @param bool $strict Whether to use strict validation
     */
    public function setValidationStrict($strict) {
        $this->validationStrict = (bool)$strict;
    }
    
    /**
     * Get validation strictness
     * 
     * @return bool Current validation strictness
     */
    public function isValidationStrict() {
        return $this->validationStrict;
    }
    
    /**
     * Get service statistics
     * 
     * @return array Service configuration and statistics
     */
    public function getServiceStats() {
        return [
            'duplicate_strategy' => $this->duplicateStrategy,
            'validation_strict' => $this->validationStrict,
            'scraper_stats' => $this->scraper->getStats(),
            'available_strategies' => [
                self::DUPLICATE_SKIP,
                self::DUPLICATE_UPDATE,
                self::DUPLICATE_ERROR
            ]
        ];
    }
}