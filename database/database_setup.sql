INSERT INTO smell_types
(smell_name, description, severity, refactoring_suggestion)
VALUES
('Inefficient Data Structure',
 'Using an unsuitable data structure.',
 'High',
 'Use a more suitable data structure.'),

('Internal Getter and Setter',
 'Using getters and setters unnecessarily inside the same class.',
 'Low',
 'Access private fields directly where appropriate.'),

('Leaking Thread',
 'A thread is exposed outside its intended scope.',
 'High',
 'Encapsulate thread management.'),

('Member Ignoring Method',
 'A method does not use instance members.',
 'Low',
 'Consider making the method static or moving it.'),

('Public Data',
 'Class fields are publicly accessible.',
 'High',
 'Make fields private and use controlled access.'),

('String Concatenation',
 'Repeated string concatenation inside loops.',
 'Medium',
 'Use StringBuilder.'),

('Inefficient Data Format Parser',
 'Repeated or inefficient creation of data format parsers.',
 'Medium',
 'Reuse an appropriate parser.'),

('Leaking Inner Class',
 'An inner class exposes implementation details.',
 'Medium',
 'Restrict visibility of the inner class.'),

('Slow Loop',
 'A loop performs unnecessarily expensive operations.',
 'Medium',
 'Optimize operations inside the loop.'),

('Unclosed Closable',
 'A resource is not properly closed.',
 'High',
 'Use try-with-resources.'),

('Nested Loops',
 'Multiple loops are nested unnecessarily.',
 'Medium',
 'Reduce nesting or use a more efficient algorithm.'),

('Inefficient SQL Query',
 'A database query is inefficient.',
 'High',
 'Optimize the query and consider indexing.'),

('Lazy Class',
 'A class performs very little meaningful work.',
 'Low',
 'Merge the class with a related class if appropriate.'),

('Small Method',
 'A method is excessively short.',
 'Low',
 'Consider inlining the method if appropriate.'),

('Duplicate Code',
 'The same code appears in multiple locations.',
 'High',
 'Extract the repeated code into a reusable method.');
 SELECT * FROM smell_types;
 SELECT COUNT(*) FROM smell_types;

 CREATE TABLE analyses (
    analysis_id SERIAL PRIMARY KEY,
    file_name VARCHAR(255),
    source_code TEXT NOT NULL,
    total_smells INTEGER DEFAULT 0,
    analysis_status VARCHAR(30) DEFAULT 'Completed',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

SELECT * FROM analyses;

CREATE TABLE detected_smells (
    detection_id SERIAL PRIMARY KEY,

    analysis_id INTEGER NOT NULL
        REFERENCES analyses(analysis_id)
        ON DELETE CASCADE,

    smell_id INTEGER NOT NULL
        REFERENCES smell_types(smell_id),

    line_number INTEGER,
    code_snippet TEXT,
    severity VARCHAR(20)
        CHECK (severity IN ('Low', 'Medium', 'High')),

    explanation TEXT
);

-- Table 4: Refactorings

CREATE TABLE refactorings (
    refactoring_id SERIAL PRIMARY KEY,

    detection_id INTEGER NOT NULL
        REFERENCES detected_smells(detection_id)
        ON DELETE CASCADE,

    original_code TEXT NOT NULL,

    refactored_code TEXT NOT NULL,

    suggestion TEXT,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table 5: Users

CREATE TABLE users (
    user_id SERIAL PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Link users with their analyses

ALTER TABLE analyses
ADD COLUMN user_id INTEGER
REFERENCES users(user_id)
ON DELETE SET NULL;

-- Verify all project tables

SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
ORDER BY table_name;