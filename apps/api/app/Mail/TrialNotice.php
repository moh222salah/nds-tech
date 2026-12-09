<?php

namespace App\Mail;

use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

/** One plain-text mailable for every trial message; the wording lives in App\Support\TrialMessages. */
class TrialNotice extends Mailable
{
    /** @param list<string> $lines */
    public function __construct(public string $subjectLine, public array $lines) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: $this->subjectLine);
    }

    public function content(): Content
    {
        return new Content(text: 'emails.trial-notice');
    }
}
