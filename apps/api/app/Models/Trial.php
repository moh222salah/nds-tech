<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Trial extends Model
{
    public const PENDING = 'pending_verification';
    public const VERIFIED = 'verified';
    public const PROVISIONING = 'provisioning';
    public const ACTIVE = 'active';
    public const EXPIRED = 'expired';
    public const SUSPENDED = 'suspended';
    public const CONVERTED = 'converted';
    public const FAILED = 'failed';
    public const CANCELLED = 'cancelled';
    public const DELETED = 'deleted';

    protected $fillable = [
        'contact_lead_id', 'name', 'email', 'phone', 'company', 'market', 'locale', 'status',
        'verify_token_hash', 'pay_token', 'pay_token_hash', 'verified_at', 'site_name', 'site_url',
        'trial_starts_at', 'trial_ends_at', 'suspended_at', 'paid_at', 'payment_ref',
        'reminder_stage', 'provision_attempts', 'last_error', 'consent_at',
    ];

    protected $hidden = ['verify_token_hash', 'pay_token', 'pay_token_hash'];

    protected function casts(): array
    {
        return [
            'pay_token' => 'encrypted',
            'verified_at' => 'datetime',
            'trial_starts_at' => 'datetime',
            'trial_ends_at' => 'datetime',
            'suspended_at' => 'datetime',
            'paid_at' => 'datetime',
            'consent_at' => 'datetime',
        ];
    }

    public function lead(): BelongsTo
    {
        return $this->belongsTo(ContactLead::class, 'contact_lead_id');
    }

    /** The customer may pay (and so keep the system) while the trial runs or after it has been closed. */
    public function canPay(): bool
    {
        return in_array($this->status, [self::ACTIVE, self::EXPIRED, self::SUSPENDED], true);
    }

    public function payLink(): string
    {
        $origin = rtrim((string) config('services.billing.web_origin'), '/');

        return $origin.'/'.$this->market.'/'.$this->locale.'/free-trial/pay?token='.$this->pay_token;
    }

    public static function hashToken(string $token): string
    {
        return hash('sha256', $token);
    }
}
