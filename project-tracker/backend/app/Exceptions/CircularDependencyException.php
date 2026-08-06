<?php

namespace App\Exceptions;

use Exception;

class CircularDependencyException extends Exception
{
    protected $code = 422;
}
