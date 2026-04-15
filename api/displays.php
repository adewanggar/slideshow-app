<?php
require_once 'db.php';

header('Content-Type: application/json');

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $stmt = $pdo->query("SELECT * FROM displays ORDER BY name ASC");
    $displays = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Decode settings JSON
    foreach ($displays as &$display) {
        $display['settings'] = json_decode($display['settings'], true);
    }
    
    echo json_encode($displays);
    exit;
}

if ($method === 'POST') {
    $data = json_decode(file_get_contents('php://input'), true);
    $action = $data['action'] ?? '';

    try {
        if ($action === 'create') {
            $id = uniqid('disp_');
            $name = $data['name'];
            $defaultSettings = json_encode([
                'animation' => 'fade',
                'duration' => 7000,
                'position' => 'bottom'
            ]);
            
            $stmt = $pdo->prepare("INSERT INTO displays (id, name, settings) VALUES (?, ?, ?)");
            $stmt->execute([$id, $name, $defaultSettings]);
            
            echo json_encode(['success' => true, 'id' => $id]);
        } 
        elseif ($action === 'update') {
            $id = $data['id'];
            $name = $data['name'];
            $settings = json_encode($data['settings']);
            
            $stmt = $pdo->prepare("UPDATE displays SET name = ?, settings = ? WHERE id = ?");
            $stmt->execute([$name, $settings, $id]);
            
            echo json_encode(['success' => true]);
        }
        elseif ($action === 'delete') {
            $id = $data['id'];
            if ($id === 'default') {
                throw new Exception("Cannot delete default display");
            }
            
            // Delete display
            $stmt = $pdo->prepare("DELETE FROM displays WHERE id = ?");
            $stmt->execute([$id]);
            
            // Delete associated photos
            $stmt = $pdo->prepare("DELETE FROM photos WHERE display_id = ?");
            $stmt->execute([$id]);
            
            echo json_encode(['success' => true]);
        }
        else {
            throw new Exception("Invalid action");
        }
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => $e->getMessage()]);
    }
}
?>
