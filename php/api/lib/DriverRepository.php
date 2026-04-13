<?php
declare(strict_types=1);

namespace EmTaxi\Api;

use PDO;

final class DriverRepository
{
    public function __construct(private readonly PDO $db) {}

    /** @return list<array<string, mixed>> */
    public function all(): array
    {
        $stmt = $this->db->query(
            'SELECT id, name, phone, vehicle, rating, notes, photo_filename FROM drivers ORDER BY name ASC'
        );
        return $stmt->fetchAll();
    }

    /** @return array<string, mixed>|null */
    public function find(int $id): ?array
    {
        $stmt = $this->db->prepare(
            'SELECT id, name, phone, vehicle, rating, notes, photo_filename FROM drivers WHERE id = ? LIMIT 1'
        );
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        return $row === false ? null : $row;
    }

    /** @param array{name:string,phone:string,vehicle:string,rating:string,notes:string} $data */
    public function create(array $data): array
    {
        $stmt = $this->db->prepare(
            'INSERT INTO drivers (name, phone, vehicle, rating, notes, photo_filename) VALUES (?,?,?,?,?,NULL)'
        );
        $stmt->execute([
            $data['name'],
            $data['phone'],
            $data['vehicle'],
            $data['rating'],
            $data['notes'],
        ]);
        $id = (int) $this->db->lastInsertId();
        $created = $this->find($id);
        if ($created === null) {
            Http::jsonError('Failed to load created driver', 500, 'create');
        }
        return $created;
    }

    /** @param array<string, mixed> $fields */
    public function update(int $id, array $fields): ?array
    {
        if ($fields === []) {
            return $this->find($id);
        }
        $allowed = [
            'name' => 'name',
            'phone' => 'phone',
            'vehicle' => 'vehicle',
            'rating' => 'rating',
            'notes' => 'notes',
        ];
        $sets = [];
        $params = [];
        foreach ($fields as $k => $v) {
            if (!isset($allowed[$k])) {
                continue;
            }
            $sets[] = $allowed[$k] . ' = ?';
            $params[] = $v;
        }
        if ($sets === []) {
            return $this->find($id);
        }
        $params[] = $id;
        $sql = 'UPDATE drivers SET ' . implode(', ', $sets) . ' WHERE id = ?';
        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        return $this->find($id);
    }

    public function setPhotoFilename(int $id, ?string $filename): void
    {
        $stmt = $this->db->prepare('UPDATE drivers SET photo_filename = ? WHERE id = ?');
        $stmt->execute([$filename, $id]);
    }

    public function delete(int $id): bool
    {
        DriverPhotoStore::deleteAllForDriver($id);
        $stmt = $this->db->prepare('DELETE FROM drivers WHERE id = ?');
        $stmt->execute([$id]);
        return $stmt->rowCount() > 0;
    }
}
