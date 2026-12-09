CREATE DATABASE IF NOT EXISTS upi_platform CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE upi_platform;
CREATE TABLE admins (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 username VARCHAR(80) NOT NULL UNIQUE,
 password_hash VARCHAR(255) NOT NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;
CREATE TABLE api_keys (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 label VARCHAR(120) NOT NULL,
 api_key_hash CHAR(64) NOT NULL UNIQUE,
 status ENUM('active','disabled') NOT NULL DEFAULT 'active',
 daily_limit INT UNSIGNED NOT NULL DEFAULT 100,
 total_limit BIGINT UNSIGNED NOT NULL DEFAULT 10000,
 daily_used INT UNSIGNED NOT NULL DEFAULT 0,
 total_used BIGINT UNSIGNED NOT NULL DEFAULT 0,
 daily_reset DATE NULL,
 expires_at DATETIME NULL,
 allowed_domain VARCHAR(255) NULL,
 allowed_ip VARCHAR(45) NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 INDEX(status), INDEX(expires_at)
) ENGINE=InnoDB;
CREATE TABLE api_logs (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 api_key_id BIGINT UNSIGNED NULL,
 upi_id VARCHAR(160) NOT NULL,
 status_code SMALLINT UNSIGNED NOT NULL,
 ip_address VARCHAR(45) NOT NULL,
 user_agent VARCHAR(500) NULL,
 response_time_ms INT UNSIGNED NOT NULL DEFAULT 0,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 INDEX(api_key_id), INDEX(upi_id), INDEX(status_code), INDEX(created_at),
 CONSTRAINT fk_logs_key FOREIGN KEY(api_key_id) REFERENCES api_keys(id) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE TABLE settings (
 setting_key VARCHAR(100) PRIMARY KEY,
 setting_value TEXT NOT NULL
) ENGINE=InnoDB;
INSERT INTO settings(setting_key,setting_value) VALUES
 ('cors_origins',''),('maintenance_mode','0');
-- Create a password hash locally with PHP:
-- php -r "echo password_hash('ReplaceThisStrongPassword!', PASSWORD_DEFAULT), PHP_EOL;"
-- Then insert: INSERT INTO admins(username,password_hash) VALUES('admin','PASTE_HASH_HERE');
