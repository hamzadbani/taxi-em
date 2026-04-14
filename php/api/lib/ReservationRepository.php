<?php
declare(strict_types=1);

namespace EmTaxi\Api;

use PDO;

final class ReservationRepository
{
    public function __construct(private readonly PDO $db) {}

    /** @return list<array<string, mixed>> */
    public function all(): array
    {
        $stmt = $this->db->query(
            'SELECT id, client_name AS clientName, phone, pickup_location AS pickupLocation,
                    dropoff_location AS dropoffLocation, `date`, end_at AS `end`, status,
                    price, passengers, children_count AS childrenCount, baggage,
                    driver_name AS driverName
             FROM reservations ORDER BY `date` ASC, id ASC'
        );
        return $stmt->fetchAll();
    }

    /** @return array<string, mixed>|null */
    public function find(int $id): ?array
    {
        $stmt = $this->db->prepare(
            'SELECT id, client_name AS clientName, phone, pickup_location AS pickupLocation,
                    dropoff_location AS dropoffLocation, `date`, end_at AS `end`, status,
                    price, passengers, children_count AS childrenCount, baggage,
                    driver_name AS driverName
             FROM reservations WHERE id = ? LIMIT 1'
        );
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        return $row === false ? null : $row;
    }

    /** @param array<string, mixed> $data */
    public function create(array $data): array
    {
        $stmt = $this->db->prepare(
            'INSERT INTO reservations
            (client_name, phone, pickup_location, dropoff_location, `date`, end_at, status, price, passengers, children_count, baggage, driver_name)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?)'
        );
        $stmt->execute([
            $data['client_name'],
            $data['phone'],
            $data['pickup_location'],
            $data['dropoff_location'],
            $data['date'],
            $data['end_at'],
            $data['status'],
            $data['price'],
            $data['passengers'],
            $data['children_count'],
            $data['baggage'],
            $data['driver_name'],
        ]);
        $id = (int) $this->db->lastInsertId();
        $created = $this->find($id);
        if ($created === null) {
            Http::jsonError('Failed to load created reservation', 500, 'create');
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
            'client_name' => 'client_name',
            'phone' => 'phone',
            'pickup_location' => 'pickup_location',
            'dropoff_location' => 'dropoff_location',
            'date' => '`date`',
            'end_at' => 'end_at',
            'status' => 'status',
            'price' => 'price',
            'passengers' => 'passengers',
            'children_count' => 'children_count',
            'baggage' => 'baggage',
            'driver_name' => 'driver_name',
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
        $sql = 'UPDATE reservations SET ' . implode(', ', $sets) . ' WHERE id = ?';
        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        return $this->find($id);
    }

    public function delete(int $id): bool
    {
        $stmt = $this->db->prepare('DELETE FROM reservations WHERE id = ?');
        $stmt->execute([$id]);
        return $stmt->rowCount() > 0;
    }
}
