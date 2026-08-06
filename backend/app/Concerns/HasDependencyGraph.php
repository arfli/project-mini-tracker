<?php

namespace App\Concerns;

/**
 * Shared cycle-detection logic for self-referential "depends on" graphs.
 * Any model using this trait must define a `dependencies()` BelongsToMany
 * relation pointing back to itself (the things IT depends on) and a
 * `dependents()` inverse BelongsToMany (things that depend on IT).
 */
trait HasDependencyGraph
{
    /**
     * Would adding "$this depends on $candidateId" create a cycle
     * (direct or indirect)? True if $candidateId is $this itself, or if
     * $candidateId can already (transitively) reach back to $this through
     * its own dependency chain.
     */
    public function wouldCreateCycle(int $candidateId): bool
    {
        if ($candidateId === $this->id) {
            return true;
        }

        return static::canReach($candidateId, $this->id);
    }

    /**
     * BFS over the dependency graph: can we get from $fromId to $targetId
     * by repeatedly following "depends on" edges?
     */
    protected static function canReach(int $fromId, int $targetId): bool
    {
        $visited = [];
        $queue = [$fromId];

        while (! empty($queue)) {
            $currentId = array_shift($queue);

            if ($currentId === $targetId) {
                return true;
            }

            if (in_array($currentId, $visited, true)) {
                continue;
            }
            $visited[] = $currentId;

            $node = static::find($currentId);
            if (! $node) {
                continue;
            }

            foreach ($node->dependencies()->pluck(static::table() . '.id') as $depId) {
                $queue[] = (int) $depId;
            }
        }

        return false;
    }

    protected static function table(): string
    {
        return (new static())->getTable();
    }

    /**
     * Validate a full list of proposed dependency ids for $this model
     * (used on create/update). Throws if any would form a cycle.
     *
     * @param  int[]  $dependencyIds
     * @throws \App\Exceptions\CircularDependencyException
     */
    public function assertNoCycles(array $dependencyIds): void
    {
        foreach ($dependencyIds as $depId) {
            if ($this->wouldCreateCycle((int) $depId)) {
                throw new \App\Exceptions\CircularDependencyException(
                    "Circular dependency detected: cannot depend on #{$depId}."
                );
            }
        }
    }
}
