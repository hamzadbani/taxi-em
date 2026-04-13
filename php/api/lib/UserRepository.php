<?php
declare(strict_types=1);

namespace EmTaxi\Api;

use PDO;

final class UserRepository
{
    public function __construct(private readonly PDO $db) {}

    /** @return array{id:int,email:string,role:string}|null */
    public function findById(int $id): ?array
    {
        $stmt = $this->db->prepare(
            'SELECT id, email, password, role FROM users WHERE id = ? LIMIT 1'
        );
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        if ($row === false) {
            return null;
        }
        return [
            'id' => (int) $row['id'],
            'email' => (string) $row['email'],
            'password' => (string) $row['password'],
            'role' => (string) $row['role'],
        ];
    }

    public function emailTakenByOther(string $email, int $excludeId): bool
    {
        $stmt = $this->db->prepare(
            'SELECT 1 FROM users WHERE email = ? AND id != ? LIMIT 1'
        );
        $stmt->execute([mb_strtolower($email), $excludeId]);
        return $stmt->fetch() !== false;
    }

    public function updateCredentials(int $id, ?string $newEmail, ?string $newPasswordHash): void
    {
        if ($newEmail === null && $newPasswordHash === null) {
            return;
        }
        if ($newEmail !== null && $newPasswordHash !== null) {
            $stmt = $this->db->prepare(
                'UPDATE users SET email = ?, password = ? WHERE id = ?'
            );
            $stmt->execute([mb_strtolower($newEmail), $newPasswordHash, $id]);
            return;
        }
        if ($newEmail !== null) {
            $stmt = $this->db->prepare('UPDATE users SET email = ? WHERE id = ?');
            $stmt->execute([mb_strtolower($newEmail), $id]);
            return;
        }
        $stmt = $this->db->prepare('UPDATE users SET password = ? WHERE id = ?');
        $stmt->execute([$newPasswordHash, $id]);
    }
}
