<?php
/**
 * Data validation and sanitization utility class
 * Provides comprehensive validation and sanitization methods for economic data
 */

class DataValidator {
    
    /**
     * Validate and sanitize economic data array
     * Returns sanitized data array or throws exception if validation fails
     */
    public static function validateEconomicData($data, $strict = false) {
        $sanitized = [];
        $errors = [];
        
        // Validate and sanitize type
        if (isset($data['type'])) {
            $sanitized['type'] = self::sanitizeString($data['type']);
            if (!in_array($sanitized['type'], EconomicData::VALID_TYPES)) {
                $errors['type'] = 'Invalid economic data type';
            }
        } elseif ($strict) {
            $errors['type'] = 'Type is required';
        }
        
        // Validate and sanitize release_date
        if (isset($data['release_date'])) {
            $sanitized['release_date'] = self::sanitizeDate($data['release_date']);
            if (is_null($sanitized['release_date'])) {
                $errors['release_date'] = 'Invalid date format';
            }
        } elseif ($strict) {
            $errors['release_date'] = 'Release date is required';
        }
        
        // Validate and sanitize optional fields
        $optionalFields = ['time', 'actual', 'forecast', 'previous'];
        foreach ($optionalFields as $field) {
            if (isset($data[$field])) {
                switch ($field) {
                    case 'time':
                        $sanitized[$field] = self::sanitizeTime($data[$field]);
                        break;
                    case 'actual':
                    case 'forecast':
                    case 'previous':
                        $sanitized[$field] = self::sanitizeNumeric($data[$field]);
                        break;
                }
            }
        }
        
        if (!empty($errors)) {
            throw new InvalidArgumentException('Validation failed: ' . json_encode($errors));
        }
        
        return $sanitized;
    }
    
    /**
     * Sanitize string input
     */
    public static function sanitizeString($value) {
        if (is_null($value) || $value === '') {
            return null;
        }
        
        // Convert to string and trim whitespace
        $value = trim((string)$value);
        
        // Remove HTML tags and special characters
        $value = strip_tags($value);
        
        // Remove extra whitespace
        $value = preg_replace('/\s+/', ' ', $value);
        
        return $value === '' ? null : $value;
    }
    
    /**
     * Sanitize numeric input (handles various formats)
     */
    public static function sanitizeNumeric($value) {
        if (is_null($value) || $value === '') {
            return null;
        }
        
        // Handle string representations
        if (is_string($value)) {
            $value = trim($value);
            
            // Handle common text representations
            if (strtolower($value) === 'n/a' || strtolower($value) === 'na' || $value === '-') {
                return null;
            }
            
            // Remove percentage signs and other common symbols
            $value = str_replace(['%', '$', ','], '', $value);
            
            // Remove any non-numeric characters except decimal point and minus sign
            $value = preg_replace('/[^0-9.\-]/', '', $value);
            
            // Handle multiple decimal points (keep only the first one)
            $parts = explode('.', $value);
            if (count($parts) > 2) {
                $value = $parts[0] . '.' . implode('', array_slice($parts, 1));
            }
        }
        
        // Validate as float
        $filtered = filter_var($value, FILTER_VALIDATE_FLOAT);
        return $filtered !== false ? $filtered : null;
    }
    
    /**
     * Sanitize date input (supports multiple formats)
     */
    public static function sanitizeDate($value) {
        if (is_null($value) || $value === '') {
            return null;
        }
        
        $value = trim((string)$value);
        
        // If already in YYYY-MM-DD format, validate and return
        if (self::isValidDateFormat($value, 'Y-m-d')) {
            return $value;
        }
        
        // Try common date formats
        $formats = [
            'Y-m-d',      // 2024-01-15
            'd/m/Y',      // 15/01/2024
            'm/d/Y',      // 01/15/2024
            'd-m-Y',      // 15-01-2024
            'm-d-Y',      // 01-15-2024
            'Y/m/d',      // 2024/01/15
            'd.m.Y',      // 15.01.2024
            'M d, Y',     // Jan 15, 2024
            'F d, Y',     // January 15, 2024
        ];
        
        foreach ($formats as $format) {
            $date = DateTime::createFromFormat($format, $value);
            if ($date && $date->format($format) === $value) {
                return $date->format('Y-m-d');
            }
        }
        
        // Try strtotime as fallback
        $timestamp = strtotime($value);
        if ($timestamp !== false) {
            return date('Y-m-d', $timestamp);
        }
        
        return null;
    }
    
    /**
     * Sanitize time input (supports multiple formats)
     */
    public static function sanitizeTime($value) {
        if (is_null($value) || $value === '') {
            return null;
        }
        
        $value = trim((string)$value);
        
        // If already in HH:MM:SS format, validate and return
        if (self::isValidTimeFormat($value)) {
            return $value;
        }
        
        // Handle HH:MM format
        if (preg_match('/^(\d{1,2}):(\d{2})$/', $value, $matches)) {
            $hour = (int)$matches[1];
            $minute = (int)$matches[2];
            
            if ($hour <= 23 && $minute <= 59) {
                return sprintf('%02d:%02d:00', $hour, $minute);
            }
        }
        
        // Handle 12-hour format (e.g., "1:30 PM")
        if (preg_match('/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i', $value, $matches)) {
            $hour = (int)$matches[1];
            $minute = (int)$matches[2];
            $ampm = strtoupper($matches[3]);
            
            if ($hour >= 1 && $hour <= 12 && $minute <= 59) {
                if ($ampm === 'PM' && $hour !== 12) {
                    $hour += 12;
                } elseif ($ampm === 'AM' && $hour === 12) {
                    $hour = 0;
                }
                return sprintf('%02d:%02d:00', $hour, $minute);
            }
        }
        
        return null;
    }
    
    /**
     * Sanitize datetime input
     */
    public static function sanitizeDateTime($value) {
        if (is_null($value) || $value === '') {
            return null;
        }
        
        $value = trim((string)$value);
        
        // Try to parse datetime
        $timestamp = strtotime($value);
        if ($timestamp !== false) {
            return date('Y-m-d H:i:s', $timestamp);
        }
        
        return null;
    }
    
    /**
     * Validate date format
     */
    private static function isValidDateFormat($date, $format = 'Y-m-d') {
        $d = DateTime::createFromFormat($format, $date);
        return $d && $d->format($format) === $date;
    }
    
    /**
     * Validate time format (HH:MM:SS)
     */
    private static function isValidTimeFormat($time) {
        return preg_match('/^([01]?[0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]$/', $time) === 1;
    }
    
    /**
     * Sanitize array of economic data records
     */
    public static function sanitizeDataArray($dataArray, $strict = false) {
        if (!is_array($dataArray)) {
            throw new InvalidArgumentException('Input must be an array');
        }
        
        $sanitized = [];
        $errors = [];
        
        foreach ($dataArray as $index => $data) {
            try {
                $sanitized[] = self::validateEconomicData($data, $strict);
            } catch (InvalidArgumentException $e) {
                $errors[$index] = $e->getMessage();
            }
        }
        
        if (!empty($errors) && $strict) {
            throw new InvalidArgumentException('Multiple validation errors: ' . json_encode($errors));
        }
        
        return [
            'data' => $sanitized,
            'errors' => $errors
        ];
    }
    
    /**
     * Validate date range parameters
     */
    public static function validateDateRange($startDate, $endDate) {
        $errors = [];
        
        // Sanitize dates
        $sanitizedStart = self::sanitizeDate($startDate);
        $sanitizedEnd = self::sanitizeDate($endDate);
        
        if (!is_null($startDate) && is_null($sanitizedStart)) {
            $errors['start_date'] = 'Invalid start date format';
        }
        
        if (!is_null($endDate) && is_null($sanitizedEnd)) {
            $errors['end_date'] = 'Invalid end date format';
        }
        
        // Check date range logic
        if (!is_null($sanitizedStart) && !is_null($sanitizedEnd)) {
            if (strtotime($sanitizedStart) > strtotime($sanitizedEnd)) {
                $errors['date_range'] = 'Start date must be before or equal to end date';
            }
        }
        
        if (!empty($errors)) {
            throw new InvalidArgumentException('Date range validation failed: ' . json_encode($errors));
        }
        
        return [
            'start_date' => $sanitizedStart,
            'end_date' => $sanitizedEnd
        ];
    }
    
    /**
     * Validate pagination parameters
     */
    public static function validatePagination($limit, $offset) {
        $errors = [];
        
        // Validate limit
        if (!is_null($limit)) {
            $limit = filter_var($limit, FILTER_VALIDATE_INT);
            if ($limit === false || $limit < 1 || $limit > 1000) {
                $errors['limit'] = 'Limit must be an integer between 1 and 1000';
            }
        } else {
            $limit = 100; // Default limit
        }
        
        // Validate offset
        if (!is_null($offset)) {
            $offset = filter_var($offset, FILTER_VALIDATE_INT);
            if ($offset === false || $offset < 0) {
                $errors['offset'] = 'Offset must be a non-negative integer';
            }
        } else {
            $offset = 0; // Default offset
        }
        
        if (!empty($errors)) {
            throw new InvalidArgumentException('Pagination validation failed: ' . json_encode($errors));
        }
        
        return [
            'limit' => $limit,
            'offset' => $offset
        ];
    }
}