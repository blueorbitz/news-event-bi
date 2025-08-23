<?php
/**
 * EconomicData model class
 * Represents economic data with validation and data type conversion
 * Handles Core PPI and Core CPI data structure and validation
 */

require_once __DIR__ . '/DataValidator.php';

class EconomicData {
    public $id;
    public $type;           // "Core PPI" or "Core CPI"
    public $releaseDate;    // Date string (YYYY-MM-DD)
    public $time;           // Time string (HH:MM:SS)
    public $actual;         // Float or null
    public $forecast;       // Float or null
    public $previous;       // Float or null
    public $createdAt;      // DateTime string
    public $updatedAt;      // DateTime string
    
    // Valid economic data types
    const VALID_TYPES = ['Core PPI', 'Core CPI'];
    
    // Validation error messages
    private $errors = [];
    
    /**
     * Constructor
     */
    public function __construct($data = []) {
        if (!empty($data)) {
            $this->fromArray($data);
        }
    }
    
    /**
     * Validate the economic data
     * Returns true if valid, false otherwise
     */
    public function validate() {
        $this->errors = [];
        
        // Validate type
        if (empty($this->type)) {
            $this->errors['type'] = 'Type is required';
        } elseif (!in_array($this->type, self::VALID_TYPES)) {
            $this->errors['type'] = 'Type must be one of: ' . implode(', ', self::VALID_TYPES);
        }
        
        // Validate release date
        if (empty($this->releaseDate)) {
            $this->errors['releaseDate'] = 'Release date is required';
        } elseif (!$this->isValidDate($this->releaseDate)) {
            $this->errors['releaseDate'] = 'Release date must be in YYYY-MM-DD format';
        }
        
        // Validate time (optional)
        if (!empty($this->time) && !$this->isValidTime($this->time)) {
            $this->errors['time'] = 'Time must be in HH:MM:SS format';
        }
        
        // Validate numeric fields (optional but must be numeric if provided)
        if (!is_null($this->actual) && !is_numeric($this->actual)) {
            $this->errors['actual'] = 'Actual value must be numeric';
        }
        
        if (!is_null($this->forecast) && !is_numeric($this->forecast)) {
            $this->errors['forecast'] = 'Forecast value must be numeric';
        }
        
        if (!is_null($this->previous) && !is_numeric($this->previous)) {
            $this->errors['previous'] = 'Previous value must be numeric';
        }
        
        return empty($this->errors);
    }
    
    /**
     * Get validation errors
     */
    public function getErrors() {
        return $this->errors;
    }
    
    /**
     * Convert object to array
     */
    public function toArray() {
        return [
            'id' => $this->id,
            'type' => $this->type,
            'release_date' => $this->releaseDate,
            'time' => $this->time,
            'actual' => $this->actual,
            'forecast' => $this->forecast,
            'previous' => $this->previous,
            'created_at' => $this->createdAt,
            'updated_at' => $this->updatedAt
        ];
    }
    
    /**
     * Create object from array data
     */
    public function fromArray($data) {
        $this->id = isset($data['id']) ? $this->sanitizeInteger($data['id']) : null;
        $this->type = isset($data['type']) ? $this->sanitizeString($data['type']) : null;
        $this->releaseDate = isset($data['release_date']) ? $this->sanitizeDate($data['release_date']) : null;
        $this->time = isset($data['time']) ? $this->sanitizeTime($data['time']) : null;
        $this->actual = isset($data['actual']) ? $this->sanitizeFloat($data['actual']) : null;
        $this->forecast = isset($data['forecast']) ? $this->sanitizeFloat($data['forecast']) : null;
        $this->previous = isset($data['previous']) ? $this->sanitizeFloat($data['previous']) : null;
        $this->createdAt = isset($data['created_at']) ? $this->sanitizeDateTime($data['created_at']) : null;
        $this->updatedAt = isset($data['updated_at']) ? $this->sanitizeDateTime($data['updated_at']) : null;
        
        return $this;
    }
    
    /**
     * Create object from array data (static method)
     */
    public static function createFromArray($data) {
        $instance = new self();
        return $instance->fromArray($data);
    }
    
    /**
     * Sanitize string input
     */
    private function sanitizeString($value) {
        if (is_null($value) || $value === '') {
            return null;
        }
        return trim(strip_tags((string)$value));
    }
    
    /**
     * Sanitize integer input
     */
    private function sanitizeInteger($value) {
        if (is_null($value) || $value === '') {
            return null;
        }
        return filter_var($value, FILTER_VALIDATE_INT) !== false ? (int)$value : null;
    }
    
    /**
     * Sanitize float input
     */
    private function sanitizeFloat($value) {
        return DataValidator::sanitizeNumeric($value);
    }
    
    /**
     * Sanitize date input
     */
    private function sanitizeDate($value) {
        return DataValidator::sanitizeDate($value);
    }
    
    /**
     * Sanitize time input
     */
    private function sanitizeTime($value) {
        return DataValidator::sanitizeTime($value);
    }
    
    /**
     * Sanitize datetime input
     */
    private function sanitizeDateTime($value) {
        return DataValidator::sanitizeDateTime($value);
    }
    
    /**
     * Validate date format (YYYY-MM-DD)
     */
    private function isValidDate($date) {
        if (!is_string($date)) {
            return false;
        }
        
        $d = DateTime::createFromFormat('Y-m-d', $date);
        return $d && $d->format('Y-m-d') === $date;
    }
    
    /**
     * Validate time format (HH:MM:SS)
     */
    private function isValidTime($time) {
        if (!is_string($time)) {
            return false;
        }
        
        return preg_match('/^([01]?[0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]$/', $time) === 1;
    }
    
    /**
     * Convert scraped data to EconomicData format
     * Handles common data extraction scenarios from web scraping
     */
    public static function fromScrapedData($scrapedData, $type) {
        $data = [
            'type' => $type,
            'release_date' => $scrapedData['ReleaseDate'] ?? $scrapedData['release_date'] ?? null,
            'time' => $scrapedData['Time'] ?? $scrapedData['time'] ?? null,
            'actual' => $scrapedData['Actual'] ?? $scrapedData['actual'] ?? null,
            'forecast' => $scrapedData['Forecast'] ?? $scrapedData['forecast'] ?? null,
            'previous' => $scrapedData['Previous'] ?? $scrapedData['previous'] ?? null
        ];
        
        return new self($data);
    }
    
    /**
     * Get database insert data
     * Returns array suitable for database insertion
     */
    public function getInsertData() {
        return [
            'type' => $this->type,
            'release_date' => $this->releaseDate,
            'time' => $this->time,
            'actual' => $this->actual,
            'forecast' => $this->forecast,
            'previous' => $this->previous
        ];
    }
    
    /**
     * Get database update data
     * Returns array suitable for database updates (excludes created_at)
     */
    public function getUpdateData() {
        $data = $this->getInsertData();
        $data['updated_at'] = date('Y-m-d H:i:s');
        return $data;
    }
    
    /**
     * Check if this record represents the same data point as another
     * Used for duplicate detection
     */
    public function isSameDataPoint(EconomicData $other) {
        return $this->type === $other->type && 
               $this->releaseDate === $other->releaseDate;
    }
    
    /**
     * Get a human-readable string representation
     */
    public function __toString() {
        return sprintf(
            '%s - %s: Actual=%s, Forecast=%s, Previous=%s',
            $this->type,
            $this->releaseDate,
            $this->actual ?? 'N/A',
            $this->forecast ?? 'N/A',
            $this->previous ?? 'N/A'
        );
    }
}