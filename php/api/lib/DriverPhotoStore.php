<?php
declare(strict_types=1);

namespace EmTaxi\Api;

final class DriverPhotoStore
{
    private const MAX_BYTES = 5 * 1024 * 1024;

    /** @var array<string, string> mime -> extension */
    private const ALLOWED = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
        'image/gif' => 'gif',
    ];

    public static function baseDir(): string
    {
        return dirname(__DIR__, 2) . '/storage/driver-photos';
    }

    public static function ensureBaseDir(): void
    {
        $dir = self::baseDir();
        if (!is_dir($dir)) {
            mkdir($dir, 0755, true);
        }
    }

    /** @return list<string> absolute paths removed */
    public static function deleteAllForDriver(int $id): array
    {
        $removed = [];
        $pattern = self::baseDir() . '/' . $id . '.*';
        foreach (glob($pattern) ?: [] as $path) {
            if (is_file($path) && unlink($path)) {
                $removed[] = $path;
            }
        }
        return $removed;
    }

    public static function pathFor(int $id, string $ext): string
    {
        return self::baseDir() . '/' . $id . '.' . $ext;
    }

    /** @return array{0: string, 1: string}|null [absolute path, mime] */
    public static function resolveExisting(int $id, ?string $filenameInDb): ?array
    {
        if ($filenameInDb === null || $filenameInDb === '') {
            return null;
        }
        $name = basename($filenameInDb);
        if (!preg_match('/^' . preg_quote((string) $id, '/') . '\.[a-z0-9]+$/i', $name)) {
            return null;
        }
        $ext = strtolower(pathinfo($name, PATHINFO_EXTENSION));
        if (!in_array($ext, ['jpg', 'jpeg', 'png', 'webp', 'gif'], true)) {
            return null;
        }
        $path = self::baseDir() . '/' . $name;
        if (!is_file($path)) {
            return null;
        }
        $mime = match ($ext) {
            'jpg', 'jpeg' => 'image/jpeg',
            'png' => 'image/png',
            'webp' => 'image/webp',
            'gif' => 'image/gif',
            default => 'application/octet-stream',
        };
        return [$path, $mime];
    }

    /**
     * Save upload for driver id; updates DB filename. Deletes previous image files for this id.
     *
     * @param array{tmp_name: string, error: int, size: int} $file $_FILES['photo']
     * @return string stored basename (e.g. "12.jpg")
     */
    public static function saveUpload(int $id, array $file, DriverRepository $repo): string
    {
        $err = (int) ($file['error'] ?? UPLOAD_ERR_NO_FILE);
        if ($err !== UPLOAD_ERR_OK) {
            $msg = match ($err) {
                UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE => 'Photo exceeds server upload size limit',
                UPLOAD_ERR_PARTIAL => 'Photo upload was incomplete',
                UPLOAD_ERR_NO_FILE => 'No photo file was received',
                UPLOAD_ERR_NO_TMP_DIR => 'Server has no temporary folder for uploads',
                UPLOAD_ERR_CANT_WRITE, UPLOAD_ERR_EXTENSION => 'Photo could not be written on the server',
                default => 'Photo upload failed',
            };
            Http::jsonError($msg, 400, 'upload');
        }
        if (($file['size'] ?? 0) > self::MAX_BYTES) {
            Http::jsonError('Photo must be at most 5 MB', 422, 'validation');
        }
        $tmp = (string) ($file['tmp_name'] ?? '');
        if ($tmp === '' || !is_uploaded_file($tmp)) {
            Http::jsonError('Invalid upload', 400, 'upload');
        }
        $finfo = new \finfo(FILEINFO_MIME_TYPE);
        $mime = $finfo->file($tmp);
        if ($mime === false || !isset(self::ALLOWED[$mime])) {
            Http::jsonError('Photo must be JPEG, PNG, WebP, or GIF', 422, 'validation');
        }
        $ext = self::ALLOWED[$mime];
        self::ensureBaseDir();
        self::deleteAllForDriver($id);
        $dest = self::pathFor($id, $ext);
        if (!move_uploaded_file($tmp, $dest)) {
            Http::jsonError('Could not store photo', 500, 'upload');
        }
        $basename = basename($dest);
        $repo->setPhotoFilename($id, $basename);
        return $basename;
    }
}
