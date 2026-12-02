<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Laravel\Sanctum\HasApiTokens;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Support\Collection;

#[Fillable(['name', 'email', 'password', 'markets'])]
#[Hidden(['password', 'remember_token', 'mfa_secret', 'mfa_recovery_codes', 'mfa_last_step'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    /** Permissions that affect every market, so market-restricted accounts never hold them. */
    public const GLOBAL_PERMISSIONS = [
        'users.view', 'users.create', 'users.update', 'users.assign_roles', 'seo.manage', 'media.delete', 'activity.view',
    ];

    /** The only account that may assign roles, per-user permissions and dashboard sections. */
    public const OWNER_EMAIL = 'admin@nds.com';

    public function isOwner(): bool
    {
        return strtolower((string) $this->email) === self::OWNER_EMAIL;
    }

    /** A JSON list stored on the user row (perm_grants, perm_denies, hidden_sections); empty when the column is absent or null. */
    public function overrideList(string $key): array
    {
        $raw = $this->attributes[$key] ?? null;
        if ($raw === null) return [];
        $decoded = is_array($raw) ? $raw : json_decode((string) $raw, true);

        return is_array($decoded) ? array_values($decoded) : [];
    }

    /** Role permissions plus individual grants, minus individual denials. The owner is never reduced. */
    public function effectivePermissions(): Collection
    {
        $this->loadMissing('roles.permissions');
        $owner = $this->isOwner();
        $denied = $owner ? [] : $this->overrideList('perm_denies');

        return $this->roles
            ->flatMap(fn ($role) => $role->permissions->pluck('slug'))
            ->merge($owner ? [] : $this->overrideList('perm_grants'))
            ->unique()
            ->reject(fn ($slug) => in_array($slug, $denied, true))
            ->values();
    }

    public function roles(): BelongsToMany
    {
        return $this->belongsToMany(Role::class)->withTimestamps();
    }

    public function hasPermission(string $permission): bool
    {
        $owner = $this->isOwner();
        if (! $owner && in_array($permission, $this->overrideList('perm_denies'), true)) {
            return false;
        }
        if (in_array($permission, self::GLOBAL_PERMISSIONS, true) && $this->marketRestriction() !== null) {
            return false;
        }
        if (! $owner && in_array($permission, $this->overrideList('perm_grants'), true)) {
            return true;
        }

        return $this->roles()
            ->whereHas('permissions', fn ($query) => $query->where('slug', $permission))
            ->exists();
    }

    /** The markets this account is limited to, or null when it may work on every market. */
    public function marketRestriction(): ?array
    {
        if (empty($this->markets) || $this->roles()->where('slug', 'super-admin')->exists()) {
            return null;
        }

        return array_values($this->markets);
    }

    public function coversMarkets(array $markets): bool
    {
        $restriction = $this->marketRestriction();

        return $restriction === null || array_diff($markets, $restriction) === [];
    }

    public function sharesMarket(array $markets): bool
    {
        $restriction = $this->marketRestriction();

        return $restriction === null || array_intersect($markets, $restriction) !== [];
    }

    public function hasMfa(): bool
    {
        return $this->mfa_enabled_at !== null;
    }

    public function clearMfa(): void
    {
        $this->forceFill([
            'mfa_secret' => null,
            'mfa_recovery_codes' => null,
            'mfa_last_step' => null,
            'mfa_enabled_at' => null,
        ])->save();
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'disabled_at' => 'datetime',
            'password' => 'hashed',
            'markets' => 'array',
            'mfa_secret' => 'encrypted',
            'mfa_recovery_codes' => 'encrypted:array',
            'mfa_enabled_at' => 'datetime',
        ];
    }
}
