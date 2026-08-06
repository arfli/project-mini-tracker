<?php

namespace App\Exceptions;

use Exception;

class ScheduleConflictException extends Exception
{
    protected $code = 422;

    public function __construct(public readonly array $conflictingProjects, string $message)
    {
        parent::__construct($message);
    }
}
