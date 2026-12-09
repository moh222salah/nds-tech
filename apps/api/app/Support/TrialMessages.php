<?php

namespace App\Support;

use App\Models\Trial;

/** Subject + lines of every trial email, in Arabic or English. Each method returns [subject, lines]. */
class TrialMessages
{
    private static function days(): int
    {
        return (int) config('services.trials.days', 10);
    }

    private static function ends(Trial $trial): string
    {
        return $trial->trial_ends_at?->format('Y-m-d') ?? '-';
    }

    /** @return array{0: string, 1: list<string>} */
    public static function verify(Trial $trial, string $link): array
    {
        $days = self::days();

        return $trial->locale === 'ar'
            ? ['أكّد بريدك الإلكتروني لبدء التجربة المجانية', [
                "مرحبًا {$trial->name}،",
                "شكرًا لتسجيلك في التجربة المجانية من NDS Technology لمدة {$days} أيام.",
                'اضغط على الرابط التالي لتأكيد بريدك وبدء تجهيز نظامك:',
                $link,
                'إذا لم تطلب هذه التجربة يمكنك تجاهل هذه الرسالة.',
            ]]
            : ['Confirm your email to start your free trial', [
                "Hello {$trial->name},",
                "Thank you for registering for the {$days}-day NDS Technology free trial.",
                'Open the link below to confirm your email and start setting up your system:',
                $link,
                'If you did not request this trial, you can ignore this message.',
            ]];
    }

    /** @return array{0: string, 1: list<string>} */
    public static function welcome(Trial $trial, string $password): array
    {
        $days = self::days();
        $ends = self::ends($trial);

        return $trial->locale === 'ar'
            ? ['نظامك التجريبي جاهز', [
                "مرحبًا {$trial->name}،",
                "تم تجهيز نظامك التجريبي لمدة {$days} أيام.",
                "الرابط: {$trial->site_url}",
                "اسم المستخدم: {$trial->email}",
                "كلمة المرور المؤقتة: {$password}",
                'يرجى تغيير كلمة المرور بعد أول تسجيل دخول.',
                "تنتهي التجربة بتاريخ: {$ends}",
                'للاشتراك والاستمرار في استخدام النظام بعد انتهاء التجربة:',
                $trial->payLink(),
            ]]
            : ['Your trial system is ready', [
                "Hello {$trial->name},",
                "Your {$days}-day trial system is ready.",
                "URL: {$trial->site_url}",
                "Username: {$trial->email}",
                "Temporary password: {$password}",
                'Please change the password after your first sign-in.',
                "The trial ends on: {$ends}",
                'To subscribe and keep using the system after the trial:',
                $trial->payLink(),
            ]];
    }

    /** @return array{0: string, 1: list<string>} */
    public static function reminder(Trial $trial, int $daysLeft): array
    {
        $ends = self::ends($trial);

        return $trial->locale === 'ar'
            ? ["متبقي {$daysLeft} يوم على انتهاء تجربتك", [
                "مرحبًا {$trial->name}،",
                "تنتهي تجربتك المجانية بتاريخ {$ends}، وبعدها يتوقف النظام مؤقتًا.",
                'للاستمرار دون انقطاع:',
                $trial->payLink(),
            ]]
            : ["{$daysLeft} day(s) left in your trial", [
                "Hello {$trial->name},",
                "Your free trial ends on {$ends}; after that the system is paused.",
                'To keep using it without interruption:',
                $trial->payLink(),
            ]];
    }

    /** @return array{0: string, 1: list<string>} */
    public static function expired(Trial $trial): array
    {
        $keep = (int) config('services.trials.retention_days', 30);

        return $trial->locale === 'ar'
            ? ['انتهت تجربتك المجانية', [
                "مرحبًا {$trial->name}،",
                "انتهت التجربة المجانية وتم إيقاف النظام مؤقتًا. بياناتك محفوظة لمدة {$keep} يومًا.",
                'للاشتراك وإعادة تشغيل النظام فورًا:',
                $trial->payLink(),
            ]]
            : ['Your free trial has ended', [
                "Hello {$trial->name},",
                "Your free trial has ended and the system is paused. Your data is kept for {$keep} days.",
                'To subscribe and reopen the system right away:',
                $trial->payLink(),
            ]];
    }

    /** @return array{0: string, 1: list<string>} */
    public static function paid(Trial $trial): array
    {
        return $trial->locale === 'ar'
            ? ['تم استلام الدفع', [
                "مرحبًا {$trial->name}،",
                'شكرًا لك، تم استلام الدفع ونظامك يعمل بشكل طبيعي:',
                (string) $trial->site_url,
            ]]
            : ['Payment received', [
                "Hello {$trial->name},",
                'Thank you, your payment was received and your system stays active:',
                (string) $trial->site_url,
            ]];
    }
}
