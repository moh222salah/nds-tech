<?php

namespace Tests\Feature;

use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class OwnerProtectionTest extends TestCase
{
    use RefreshDatabase;

    public function test_non_owner_cannot_take_over_the_owner_account(): void
    {
        $token = $this->managerToken();
        $owner = $this->makeUser(User::OWNER_EMAIL);

        $this->withToken($token)->patchJson('/api/v1/admin/users/'.$owner->id, [
            'password' => 'A-Very-Strong-Test-Password',
        ])->assertForbidden();

        $this->assertTrue(Hash::check('Local-Test-Password-123!', $owner->fresh()->password));
    }

    public function test_non_owner_cannot_give_an_account_the_owner_email(): void
    {
        $token = $this->managerToken();
        $target = $this->makeUser('target@example.test');

        $this->withToken($token)->patchJson('/api/v1/admin/users/'.$target->id, [
            'email' => strtoupper(User::OWNER_EMAIL),
        ])->assertForbidden();

        $this->assertSame('target@example.test', $target->fresh()->email);
    }

    private function managerToken(): string
    {
        $user = $this->makeUser('manager@example.test');
        $role = Role::query()->create(['name' => 'Manager', 'slug' => 'manager']);
        foreach (['users.view', 'users.update'] as $slug) {
            $role->permissions()->attach(Permission::query()->create(['name' => $slug, 'slug' => $slug, 'module' => 'users']));
        }
        $user->roles()->attach($role);

        return $user->createToken('test')->plainTextToken;
    }

    private function makeUser(string $email): User
    {
        return User::query()->create([
            'name' => 'Test User',
            'email' => $email,
            'password' => Hash::make('Local-Test-Password-123!'),
        ]);
    }
}
