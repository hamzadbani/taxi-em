<?php
declare(strict_types=1);

namespace EmTaxi\Api;

use PDO;

final class OrganizationRepository
{
    public function __construct(private readonly PDO $db) {}

    /** @return list<array<string, mixed>> */
    public function all(): array
    {
        $stmt = $this->db->query(
            'SELECT id, name, notes FROM organizations ORDER BY name ASC, id ASC'
        );

        return $stmt->fetchAll();
    }

    /** @return array<string, mixed>|null */
    public function find(int $id): ?array
    {
        $stmt = $this->db->prepare('SELECT id, name, notes FROM organizations WHERE id = ? LIMIT 1');
        $stmt->execute([$id]);
        $row = $stmt->fetch();

        return $row === false ? null : $row;
    }

    /** @return array<string, mixed> */
    public function create(string $name, string $notes): array
    {
        $stmt = $this->db->prepare('INSERT INTO organizations (name, notes) VALUES (?, ?)');
        $stmt->execute([$name, $notes]);
        $id = (int) $this->db->lastInsertId();
        $row = $this->find($id);
        if ($row === null) {
            Http::jsonError('Failed to load created company', 500, 'create');
        }

        return $row;
    }

    /** @param array{name?: string, notes?: string} $fields */
    public function update(int $id, array $fields): ?array
    {
        if ($fields === []) {
            return $this->find($id);
        }
        $allowed = ['name' => 'name', 'notes' => 'notes'];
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
        $sql = 'UPDATE organizations SET ' . implode(', ', $sets) . ' WHERE id = ?';
        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        return $this->find($id);
    }

    public function delete(int $id): bool
    {
        $stmt = $this->db->prepare('DELETE FROM organizations WHERE id = ?');
        $stmt->execute([$id]);

        return $stmt->rowCount() > 0;
    }

    /**
     * Aggregates non-cancelled reservations whose start `date` falls on a calendar day in [startYmd, endYmd].
     *
     * @return array{reservationCount: int, totalPrice: float}
     */
    public function reservationStats(?int $organizationId, string $startYmd, string $endYmd): array
    {
        $sql = 'SELECT COUNT(*) AS c, COALESCE(SUM(r.price), 0) AS total
                FROM reservations r
                WHERE DATE(r.`date`) BETWEEN ? AND ?
                  AND r.status <> \'cancelled\'';
        $params = [$startYmd, $endYmd];
        if ($organizationId === null) {
            $sql .= ' AND r.organization_id IS NULL';
        } else {
            $sql .= ' AND r.organization_id = ?';
            $params[] = $organizationId;
        }
        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        $row = $stmt->fetch();
        if ($row === false) {
            return ['reservationCount' => 0, 'totalPrice' => 0.0];
        }

        return [
            'reservationCount' => (int) $row['c'],
            'totalPrice' => (float) $row['total'],
        ];
    }

    /**
     * Per-partner totals in [startYmd, endYmd] (non-cancelled; reservation start date).
     *
     * @return list<array{organizationId: int, organizationName: string, reservationCount: int, totalPrice: float}>
     */
    public function partnerStatsByOrganization(
        string $startYmd,
        string $endYmd,
        ?int $onlyOrganizationId = null
    ): array {
        $sql = 'SELECT o.id AS organizationId, o.name AS organizationName,
                       COUNT(r.id) AS reservationCount,
                       COALESCE(SUM(r.price), 0) AS totalPrice
                FROM organizations o
                LEFT JOIN reservations r ON r.organization_id = o.id
                  AND DATE(r.`date`) BETWEEN ? AND ?
                  AND r.status <> \'cancelled\'';
        $params = [$startYmd, $endYmd];
        if ($onlyOrganizationId !== null) {
            $sql .= ' AND o.id = ?';
            $params[] = $onlyOrganizationId;
        }
        $sql .= ' GROUP BY o.id, o.name ORDER BY o.name ASC, o.id ASC';
        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        $out = [];
        foreach ($stmt->fetchAll() as $row) {
            $out[] = [
                'organizationId' => (int) $row['organizationId'],
                'organizationName' => (string) $row['organizationName'],
                'reservationCount' => (int) $row['reservationCount'],
                'totalPrice' => (float) $row['totalPrice'],
            ];
        }

        return $out;
    }
}
