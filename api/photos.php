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
    $stmt = $pdo->prepare("SELECT * FROM photos WHERE display_id = ? ORDER BY `order` ASC");
    $stmt->execute([$displayId]);
    $photos = $stmt->fetchAll();
    
    // Fix boolean types and numbers
    foreach ($photos as &$photo) {
        $photo['isActive'] = (bool)$photo['isActive'];
        $photo['order'] = (int)$photo['order'];
        $photo['uploadedAt'] = (int)$photo['uploadedAt'];
        $photo['size'] = (int)$photo['size'];
        $photo['rotation'] = (int)($photo['rotation'] ?? 0);
        $photo['isMuted'] = (bool)($photo['isMuted'] ?? false);
        $photo['displayId'] = $photo['display_id'];
        if (empty($photo['type'])) {
            $photo['type'] = 'image';
        }
    }
    
    echo json_encode($photos);
} 

elseif ($method === 'POST') {
    // Check if it's a file upload or a data update
    if (isset($_FILES['file'])) {
        // Handle File Upload
        $file = $_FILES['file'];
        $uploadDir = '../uploads/';
        if (!file_exists($uploadDir)) {
            mkdir($uploadDir, 0777, true);
        }

        $extension = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
        $filename = uniqid() . '.' . $extension;
        $targetPath = $uploadDir . $filename;

        // Determine media type from extension
        $videoExtensions = ['mp4', 'webm', 'mov', 'avi', 'mkv', 'm4v'];
        $mediaType = in_array($extension, $videoExtensions) ? 'video' : 'image';

        if (move_uploaded_file($file['tmp_name'], $targetPath)) {
            echo json_encode(['url' => 'uploads/' . $filename, 'type' => $mediaType]);
        } else {
            http_response_code(500);
            echo json_encode(['error' => 'Failed to move uploaded file']);
        }
    } else {
        // Handle Data Save (Create or Update specific fields)
        // Actually, for this app, we might just save the whole photo object or a list
        // But the frontend sends specific actions.
        // Let's support bulk save or single save.
        
        $input = getJsonInput();
        
        if (isset($input['action'])) {
            if ($input['action'] === 'create') {
                $p = $input['photo'];
                $displayId = $p['displayId'] ?? 'default';
                $mediaType = $p['type'] ?? 'image';
                $rotation = (int)($p['rotation'] ?? 0);
                $isMuted = isset($p['isMuted']) && $p['isMuted'] ? 1 : 0;
                $stmt = $pdo->prepare("INSERT INTO photos (id, url, isActive, `order`, uploadedAt, size, name, display_id, type, rotation, isMuted) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
                $stmt->execute([$p['id'], $p['url'], $p['isActive'] ? 1 : 0, $p['order'], $p['uploadedAt'], $p['size'], $p['name'], $displayId, $mediaType, $rotation, $isMuted]);
                echo json_encode(['success' => true]);
            }
            elseif ($input['action'] === 'update') {
               $p = $input['photo'];
               $rotation = (int)($p['rotation'] ?? 0);
               $isMuted = isset($p['isMuted']) && $p['isMuted'] ? 1 : 0;
               $stmt = $pdo->prepare("UPDATE photos SET isActive = ?, `order` = ?, rotation = ?, isMuted = ? WHERE id = ?");
               $stmt->execute([$p['isActive'] ? 1 : 0, $p['order'], $rotation, $isMuted, $p['id']]);
               echo json_encode(['success' => true]);
            }
            elseif ($input['action'] === 'rotate') {
               $id = $input['id'];
               $rotation = (int)($input['rotation'] ?? 0);
               $stmt = $pdo->prepare("UPDATE photos SET rotation = ? WHERE id = ?");
               $stmt->execute([$rotation, $id]);
               echo json_encode(['success' => true]);
            }
            elseif ($input['action'] === 'mute') {
               $id = $input['id'];
               $isMuted = isset($input['isMuted']) && $input['isMuted'] ? 1 : 0;
               $stmt = $pdo->prepare("UPDATE photos SET isMuted = ? WHERE id = ?");
               $stmt->execute([$isMuted, $id]);
               echo json_encode(['success' => true]);
            }
            elseif ($input['action'] === 'delete') {
                $id = $input['id'];
                // Get URL to delete file
                $stmt = $pdo->prepare("SELECT url FROM photos WHERE id = ?");
                $stmt->execute([$id]);
                $row = $stmt->fetch();
                
                if ($row) {
                    $filePath = '../' . $row['url'];
                    if (file_exists($filePath)) {
                        unlink($filePath);
                    }
                }
                
                $stmt = $pdo->prepare("DELETE FROM photos WHERE id = ?");
                $stmt->execute([$id]);
                echo json_encode(['success' => true]);
            }
             elseif ($input['action'] === 'reorder') {
                $photos = $input['photos'];
                $stmt = $pdo->prepare("UPDATE photos SET `order` = ? WHERE id = ?");
                foreach ($photos as $p) {
                     $stmt->execute([$p['order'], $p['id']]);
                }
                echo json_encode(['success' => true]);
            }
        }
    }
}
?>
