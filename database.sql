CREATE DATABASE IF NOT EXISTS slideshow_db;
USE slideshow_db;

CREATE TABLE IF NOT EXISTS photos (
    id VARCHAR(50) PRIMARY KEY,
    url TEXT NOT NULL,
    isActive TINYINT(1) DEFAULT 1,
    `order` INT DEFAULT 0,
    uploadedAt BIGINT NOT NULL,
    size INT NOT NULL,
    name VARCHAR(255),
    display_id VARCHAR(50) DEFAULT 'default',
    type VARCHAR(10) DEFAULT 'image',
    rotation SMALLINT DEFAULT 0,
    isMuted TINYINT(1) DEFAULT 0
);

CREATE TABLE IF NOT EXISTS audio_tracks (
    id VARCHAR(50) PRIMARY KEY,
    url TEXT NOT NULL,
    isActive TINYINT(1) DEFAULT 1,
    `order` INT DEFAULT 0,
    uploadedAt BIGINT NOT NULL,
    size INT NOT NULL,
    name VARCHAR(255),
    display_id VARCHAR(50) DEFAULT 'default'
);

CREATE TABLE IF NOT EXISTS displays (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    settings TEXT
);

CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT IGNORE INTO displays (id, name, settings) VALUES ('default', 'Default Display', '{"animation":"fade","duration":7000,"position":"bottom"}');

-- admin / admin123
INSERT IGNORE INTO users (username, password_hash) VALUES ('admin', '$2y$10$CSD.k9ql3Qjf8cfvnyi/u.rTdoEiGdiBmWUkmj78dQG7uIrCTE.la');
