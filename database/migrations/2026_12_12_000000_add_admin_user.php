<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;

/**
 * Adds users.is_admin and creates the admin login from .env:
 *   ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD (min 12 chars)
 * If ADMIN_EMAIL / ADMIN_PASSWORD are not set, only the column is added.
 * If a user with ADMIN_EMAIL already exists it is promoted to admin and its password is left unchanged.
 */
return new class extends Migration {
    public function up(): void
    {
        Schema::table('users', function (Blueprint $t) {
            $t->boolean('is_admin')->default(false)->after('password');
        });

        $email = trim((string) env('ADMIN_EMAIL', ''));
        $password = (string) env('ADMIN_PASSWORD', '');
        if ($email === '' || $password === '') {
            return;
        }
        if (! filter_var($email, FILTER_VALIDATE_EMAIL)) {
            throw new RuntimeException('ADMIN_EMAIL is not a valid email address.');
        }
        if (strlen($password) < 12) {
            throw new RuntimeException('ADMIN_PASSWORD must be at least 12 characters.');
        }

        $now = now();
        if (DB::table('users')->where('email', $email)->exists()) {
            DB::table('users')->where('email', $email)->update(['is_admin' => true, 'updated_at' => $now]);
            return;
        }
        DB::table('users')->insert([
            'name' => (string) env('ADMIN_NAME', 'Administrator'),
            'email' => $email,
            'password' => Hash::make($password),
            'is_admin' => true,
            'created_at' => $now,
            'updated_at' => $now,
        ]);
    }

    public function down(): void
    {
        $email = trim((string) env('ADMIN_EMAIL', ''));
        if ($email !== '') {
            DB::table('users')->where('email', $email)->where('is_admin', true)->delete();
        }
        Schema::table('users', function (Blueprint $t) {
            $t->dropColumn('is_admin');
        });
    }
};
