<?php
/**
 * Model autoloader
 * Include this file to automatically load all model classes
 */

// Load DataValidator first (dependency for EconomicData)
require_once __DIR__ . '/DataValidator.php';

// Load EconomicData model
require_once __DIR__ . '/EconomicData.php';