<?php

namespace Tests\Feature;

use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminUserApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_cannot_access_user_administration(): void
    {
        $this->getJson('/api/v1/admin/users')->assertUnauthorized();
    }

    public function test_user_without_user_management_permission_is_forbidden(): void
    {
        $user = User::query()->create([
            'name' => 'No Access',
            'email' => 'no-user-admin@example.test',
            'password' => Hash::make('Local-Test-Password-123!'),
        ]);

        $this->withToken($user->createToken('test')->plainTextToken)
            ->getJson('/api/v1/admin/users')
            ->assertForbidden();
    }

    public function test_owner_can_create_user_and_assign_roles(): void
    {
        $actor = $this->actorWithPermissions(['users.view', 'users.create', 'users.assign_roles'], User::OWNER_EMAIL);
        $role = Role::query()->create(['name' => 'Content Editor', 'slug' => 'content-editor']);

        $this->withToken($actor)->postJson('/api/v1/admin/users', [
            'name' => 'New Editor',
            'email' => 'EDITOR@example.test',
            'password' => 'A-Very-Strong-Test-Password',
            'role_ids' => [$role->id],
        ])->assertCreated()
            ->assertJsonPath('data.email', 'editor@example.test')
            ->assertJsonPath('data.roles.0.slug', 'content-editor');

        $this->assertDatabaseHas('users', ['email' => 'editor@example.test']);
    }

    public function test_non_owner_cannot_create_users_or_change_roles(): void
    {
        $token = $this->actorWithPermissions(['users.view', 'users.create', 'users.update', 'users.assign_roles']);
        $actor = User::query()->where('email', 'user-admin@example.test')->firstOrFail();
        $editor = Role::query()->create(['name' => 'Editor', 'slug' => 'editor-self-update']);

        $this->withToken($token)->postJson('/api/v1/admin/users', [
            'name' => 'New Editor',
            'email' => 'editor@example.test',
            'password' => 'A-Very-Strong-Test-Password',
            'role_ids' => [$editor->id],
        ])->assertForbidden();

        $this->withToken($token)->patchJson('/api/v1/admin/users/'.$actor->id, [
            'role_ids' => [$editor->id],
        ])->assertForbidden();

        $this->assertDatabaseMissing('users', ['email' => 'editor@example.test']);
        $this->assertDatabaseMissing('role_user', ['user_id' => $actor->id, 'role_id' => $editor->id]);
    }

    public function test_super_admin_cannot_remove_own_super_admin_access(): void
    {
        $token = $this->actorWithPermissions(['users.view', 'users.update', 'users.assign_roles'], User::OWNER_EMAIL);
        $actor = User::query()->where('email', User::OWNER_EMAIL)->firstOrFail();
        $superAdmin = Role::query()->create(['name' => 'Super Admin', 'slug' => 'super-admin']);
        $actor->roles()->attach($superAdmin);
        $editor = Role::query()->create(['name' => 'Editor', 'slug' => 'editor-self-demotion']);

        $this->withToken($token)->patchJson('/api/v1/admin/users/'.$actor->id, [
            'role_ids' => [$editor->id],
        ])->assertUnprocessable()->assertJsonValidationErrors(['role_ids']);
    }

    public function test_one_of_two_super_admins_can_be_demoted_but_the_last_one_cannot(): void
    {
        $token = $this->actorWithPermissions(['users.view', 'users.update', 'users.assign_roles'], User::OWNER_EMAIL);
        $actor = User::query()->where('email', User::OWNER_EMAIL)->firstOrFail();
        $superAdmin = Role::query()->create(['name' => 'Super Admin', 'slug' => 'super-admin']);
        $actor->roles()->attach($superAdmin);
        $other = $this->superAdminUser($superAdmin, 'other-super-admin@example.test');
        $editor = Role::query()->create(['name' => 'Editor', 'slug' => 'editor-last-admin-test']);

        $this->withToken($token)->patchJson('/api/v1/admin/users/'.$other->id, [
            'role_ids' => [$editor->id],
        ])->assertOk();

        $this->withToken($token)->patchJson('/api/v1/admin/users/'.$actor->id, [
            'role_ids' => [$editor->id],
        ])->assertUnprocessable()->assertJsonValidationErrors(['role_ids']);
    }

    public function test_non_super_admin_cannot_change_super_admin_credentials(): void
    {
        $token = $this->actorWithPermissions(['users.view', 'users.update', 'users.assign_roles']);
        $superAdmin = Role::query()->create(['name' => 'Super Admin', 'slug' => 'super-admin']);
        $target = $this->superAdminUser($superAdmin, 'protected@example.test');

        $this->withToken($token)->patchJson('/api/v1/admin/users/'.$target->id, [
            'email' => 'attacker@example.test',
            'password' => 'A-Very-Strong-Test-Password',
        ])->assertForbidden();

        $target->refresh();
        $this->assertSame('protected@example.test', $target->email);
        $this->assertTrue(Hash::check('Local-Test-Password-123!', $target->password));
    }

    public function test_non_super_admin_cannot_demote_a_super_admin_even_when_others_exist(): void
    {
        $token = $this->actorWithPermissions(['users.view', 'users.update', 'users.assign_roles']);
        $superAdmin = Role::query()->create(['name' => 'Super Admin', 'slug' => 'super-admin']);
        $target = $this->superAdminUser($superAdmin, 'first@example.test');
        $this->superAdminUser($superAdmin, 'second@example.test');
        $editor = Role::query()->create(['name' => 'Editor', 'slug' => 'editor-demotion']);

        $this->withToken($token)->patchJson('/api/v1/admin/users/'.$target->id, [
            'role_ids' => [$editor->id],
        ])->assertForbidden();

        $this->assertDatabaseHas('role_user', ['user_id' => $target->id, 'role_id' => $superAdmin->id]);
    }

    public function test_password_reset_revokes_the_target_users_tokens(): void
    {
        $token = $this->actorWithPermissions(['users.view', 'users.update']);
        $target = User::query()->create([
            'name' => 'Target User',
            'email' => 'revoke-me@example.test',
            'password' => Hash::make('Local-Test-Password-123!'),
        ]);
        $target->createToken('stolen-session');

        $this->withToken($token)->patchJson('/api/v1/admin/users/'.$target->id, [
            'password' => 'A-Very-Strong-Test-Password',
        ])->assertOk();

        $this->assertSame(0, $target->tokens()->count());
    }

    public function test_changing_own_password_keeps_only_the_current_token(): void
    {
        $token = $this->actorWithPermissions(['users.view', 'users.update']);
        $actor = User::query()->where('email', 'user-admin@example.test')->firstOrFail();
        $actor->createToken('another-device');

        $this->withToken($token)->patchJson('/api/v1/admin/users/'.$actor->id, [
            'password' => 'A-Very-Strong-Test-Password',
        ])->assertOk();

        $this->assertSame(['user-admin-test'], $actor->tokens()->pluck('name')->all());
    }


    public function test_admin_with_role_assignment_permission_cannot_grant_super_admin_role(): void
    {
        $token = $this->actorWithPermissions(['users.view', 'users.create', 'users.assign_roles']);
        $superAdmin = Role::query()->create(['name' => 'Super Admin', 'slug' => 'super-admin']);

        $this->withToken($token)->postJson('/api/v1/admin/users', [
            'name' => 'Escalated User',
            'email' => 'escalated@example.test',
            'password' => 'A-Very-Strong-Test-Password',
            'role_ids' => [$superAdmin->id],
        ])->assertForbidden();

        $this->assertDatabaseMissing('users', ['email' => 'escalated@example.test']);
    }

    public function test_admin_cannot_escalate_an_existing_user_to_super_admin(): void
    {
        $token = $this->actorWithPermissions(['users.view', 'users.update', 'users.assign_roles']);
        $superAdmin = Role::query()->create(['name' => 'Super Admin', 'slug' => 'super-admin']);
        $target = User::query()->create([
            'name' => 'Target User',
            'email' => 'target-user@example.test',
            'password' => Hash::make('Local-Test-Password-123!'),
        ]);

        $this->withToken($token)->patchJson('/api/v1/admin/users/'.$target->id, [
            'role_ids' => [$superAdmin->id],
        ])->assertForbidden();

        $this->assertDatabaseMissing('role_user', ['user_id' => $target->id, 'role_id' => $superAdmin->id]);
    }

    private function superAdminUser(Role $role, string $email): User
    {
        $user = User::query()->create([
            'name' => 'Super Admin',
            'email' => $email,
            'password' => Hash::make('Local-Test-Password-123!'),
        ]);
        $user->roles()->attach($role);

        return $user;
    }

    private function actorWithPermissions(array $slugs, string $email = 'user-admin@example.test'): string
    {
        $user = User::query()->create([
            'name' => 'User Administrator',
            'email' => $email,
            'password' => Hash::make('Local-Test-Password-123!'),
        ]);
        $role = Role::query()->create(['name' => 'User Admin Role', 'slug' => 'user-admin-role']);

        foreach ($slugs as $slug) {
            $permission = Permission::query()->create([
                'name' => $slug,
                'slug' => $slug,
                'module' => 'users',
            ]);
            $role->permissions()->attach($permission);
        }

        $user->roles()->attach($role);

        return $user->createToken('user-admin-test')->plainTextToken;
    }
}
