<?php
require 'db.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'OPTIONS') {
    exit(0);
}

// Helper to get input data
function getJsonInput() {
    return json_decode(file_get_contents('php://input'), true);
}

if ($method === 'GET') {
    $displayId = $_GET['display_id'] ?? 'default';
    $stmt = $pdo->prepare("SELECT * FROM audio_tracks WHERE display_id = ? ORDER BY `order` ASC");
    $stmt->execute([$displayId]);
    $tracks = $stmt->fetchAll();
    
    foreach ($tracks as &$track) {
        $track['isActive'] = (bool)$track['isActive'];
        $track['order'] = (int)$track['order'];
        $track['uploadedAt'] = (int)$track['uploadedAt'];
        $track['size'] = (int)$track['size'];
        // Map snake_case to camelCase for frontend consistency
        $track['displayId'] = $track['display_id'];
    }
    
    echo json_encode($tracks);
} 

elseif ($method === 'POST') {
    if (isset($_FILES['file'])) {
        // Handle File Upload
        $file = $_FILES['file'];
        $uploadDir = '../uploads/audio/';
        if (!file_exists($uploadDir)) {
            mkdir($uploadDir, 0777, true);
        }
        
        $extension = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
        if ($extension !== 'mp3') {
            http_response_code(400);
            echo json_encode(['error' => 'Only MP3 files are allowed']);
            exit;
        }

        $filename = uniqid() . '.' . $extension;
        $targetPath = $uploadDir . $filename;
        
        if (move_uploaded_file($file['tmp_name'], $targetPath)) {
            echo json_encode(['url' => 'uploads/audio/' . $filename]);
        } else {
            http_response_code(500);
            echo json_encode(['error' => 'Failed to move uploaded file']);
        }
    } else {
        $input = getJsonInput();
        
        if (isset($input['action'])) {
            if ($input['action'] === 'create') {
                $t = $input['track'];
                $displayId = $t['displayId'] ?? 'default';
                $stmt = $pdo->prepare("INSERT INTO audio_tracks (id, url, isActive, `order`, uploadedAt, size, name, display_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
                $stmt->execute([$t['id'], $t['url'], $t['isActive'] ? 1 : 0, $t['order'], $t['uploadedAt'], $t['size'], $t['name'], $displayId]);
                echo json_encode(['success' => true]);
            }
            elseif ($input['action'] === 'update') {
               $t = $input['track'];
               $stmt = $pdo->prepare("UPDATE audio_tracks SET isActive = ?, `order` = ? WHERE id = ?");
               $stmt->execute([$t['isActive'] ? 1 : 0, $t['order'], $t['id']]);
               echo json_encode(['success' => true]);
            }
            elseif ($input['action'] === 'delete') {
                $id = $input['id'];
                $stmt = $pdo->prepare("SELECT url FROM audio_tracks WHERE id = ?");
                $stmt->execute([$id]);
                $row = $stmt->fetch();
                
                if ($row) {
                    $filePath = '../' . $row['url'];
                    if (file_exists($filePath)) {
                        unlink($filePath);
                    }
                }
                
                $stmt = $pdo->prepare("DELETE FROM audio_tracks WHERE id = ?");
                $stmt->execute([$id]);
                echo json_encode(['success' => true]);
            }
             elseif ($input['action'] === 'reorder') {
                $tracks = $input['tracks'];
                $stmt = $pdo->prepare("UPDATE audio_tracks SET `order` = ? WHERE id = ?");
                foreach ($tracks as $t) {
                     $stmt->execute([$t['order'], $t['id']]);
                }
                echo json_encode(['success' => true]);
            }
        }
    }
}
?>
