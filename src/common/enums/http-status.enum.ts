export enum HttpStatus {
  // 2xx Success
  OK = 200,                           // GET, PUT, PATCH - successful retrieval/update
  CREATED = 201,                      // POST - successful creation
  ACCEPTED = 202,                     // Asynchronous processing accepted
  NO_CONTENT = 204,                   // DELETE - successful deletion with no content

  // 4xx Client Errors
  BAD_REQUEST = 400,                  // Invalid request format/parameters
  UNAUTHORIZED = 401,                 // Authentication required/failed
  FORBIDDEN = 403,                    // Authenticated but not authorized
  NOT_FOUND = 404,                    // Resource not found
  METHOD_NOT_ALLOWED = 405,           // HTTP method not supported
  CONFLICT = 409,                     // Resource conflict (duplicate email, etc.)
  UNPROCESSABLE_ENTITY = 422,         // Validation failed
  TOO_MANY_REQUESTS = 429,            // Rate limiting

  // 5xx Server Errors
  INTERNAL_SERVER_ERROR = 500,        // Unexpected server error
  NOT_IMPLEMENTED = 501,              // Feature not implemented
  BAD_GATEWAY = 502,                  // External service error
  SERVICE_UNAVAILABLE = 503,          // Service temporarily unavailable
  GATEWAY_TIMEOUT = 504,              // External service timeout
}

export enum ResponseStatus {
  SUCCESS = 'success',
  ERROR = 'error',
  FAIL = 'fail',
}

// Response message templates for consistency
export const StatusMessages = {
  [HttpStatus.OK]: 'Request successful',
  [HttpStatus.CREATED]: 'Resource created successfully',
  [HttpStatus.ACCEPTED]: 'Request accepted for processing',
  [HttpStatus.NO_CONTENT]: 'Resource deleted successfully',
  
  [HttpStatus.BAD_REQUEST]: 'Invalid request parameters',
  [HttpStatus.UNAUTHORIZED]: 'Authentication required',
  [HttpStatus.FORBIDDEN]: 'Access denied',
  [HttpStatus.NOT_FOUND]: 'Resource not found',
  [HttpStatus.METHOD_NOT_ALLOWED]: 'Method not allowed',
  [HttpStatus.CONFLICT]: 'Resource conflict',
  [HttpStatus.UNPROCESSABLE_ENTITY]: 'Validation failed',
  [HttpStatus.TOO_MANY_REQUESTS]: 'Too many requests',
  
  [HttpStatus.INTERNAL_SERVER_ERROR]: 'Internal server error',
  [HttpStatus.NOT_IMPLEMENTED]: 'Feature not implemented',
  [HttpStatus.BAD_GATEWAY]: 'External service error',
  [HttpStatus.SERVICE_UNAVAILABLE]: 'Service unavailable',
  [HttpStatus.GATEWAY_TIMEOUT]: 'Request timeout',
} as const;