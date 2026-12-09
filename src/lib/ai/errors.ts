export class ConfigurationError extends Error {
  readonly code = "CONFIGURATION_ERROR" as const;

  constructor(message: string) {
    super(message);
    this.name = "ConfigurationError";
  }
}

export class PlanningError extends Error {
  readonly code = "PLANNING_FAILED" as const;
  readonly phase: string;

  constructor(message: string, phase: string) {
    super(message);
    this.name = "PlanningError";
    this.phase = phase;
  }
}

export class PlanningTimeoutError extends Error {
  readonly code = "PLANNING_TIMEOUT" as const;
  readonly phase: string;

  constructor(message: string, phase: string) {
    super(message);
    this.name = "PlanningTimeoutError";
    this.phase = phase;
  }
}
