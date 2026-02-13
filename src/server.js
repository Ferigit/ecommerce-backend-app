// src/server.js
import http from 'http';
import url from 'url';
import { StringDecoder } from 'string_decoder';

class HTTPServer {
    constructor(config) {
        this.config = config;
        this.routes = {
            GET: {},
            POST: {},
            PUT: {},
            DELETE: {},
            PATCH: {}
        };
        this.middlewares = [];
    }

    // Add route handler (supports middleware)
    route(method, path, ...handlers) {
        if (!this.routes[method.toUpperCase()]) {
            throw new Error(`Invalid HTTP method: ${method}`);
        }
        
        // If multiple handlers provided, treat all but last as middleware
        if (handlers.length > 1) {
            const middlewares = handlers.slice(0, -1);
            const handler = handlers[handlers.length - 1];
            
            // Create a wrapper that runs middlewares then handler
            this.routes[method.toUpperCase()][path] = async (request, res) => {
                // Execute route-specific middlewares
                for (const middleware of middlewares) {
                    try {
                        await new Promise((resolve, reject) => {
                            const next = (err) => {
                                if (err) reject(err);
                                else resolve();
                            };
                            middleware(request, res, next);
                        });
                    } catch (error) {
                        // If middleware throws error, throw it to be handled by processRequest
                        throw error;
                    }
                }
                
                // Execute the final handler
                return await handler(request, res);
            };
        } else {
            this.routes[method.toUpperCase()][path] = handlers[0];
        }
    }

    // Add middleware
    use(middleware) {
        this.middlewares.push(middleware);
    }

    // Request handler
    async handleRequest(req, res) {
        // 1. Parse URL
        const parsedUrl = url.parse(req.url, true);
        const path = parsedUrl.pathname.replace(/^\/+|\/+$/g, '');

        // 2. Get HTTP method
        const method = req.method.toUpperCase();

        // 3. Prepare request object
        const request = {
            url: req.url,
            path,
            method,
            query: parsedUrl.query,
            headers: req.headers,
            ip: req.socket.remoteAddress,
            body: null
        };

        // 4. Parse body if exists
        if (['POST', 'PUT', 'PATCH'].includes(method)) {
            const decoder = new StringDecoder('utf-8');
            let buffer = '';

            req.on('data', (chunk) => {
                buffer += decoder.write(chunk);
            });

            req.on('end', async () => {
                buffer += decoder.end();

                // Try to parse JSON
                if (req.headers['content-type'] === 'application/json') {
                    try {
                        request.body = JSON.parse(buffer);
                    } catch {
                        // Invalid JSON
                        this.sendResponse(res, 400, { error: 'Invalid JSON' });
                        return;
                    }
                } else {
                    request.body = buffer;
                }

                // Process request with body
                await this.processRequest(request, res);
            });
        } else {
            // No body to parse
            await this.processRequest(request, res);
        }
    }

    async processRequest(request, res) {
        try {
            // 1. Execute middlewares with proper error handling
            let middlewareError = null;

            for (const middleware of this.middlewares) {
                try {
                    await new Promise((resolve, reject) => {
                        // Pass a proper next function
                        const next = (err) => {
                            if (err) {
                                reject(err);
                            } else {
                                resolve();
                            }
                        };

                        // Call middleware with all required parameters
                        middleware(request, res, next);
                    });
                } catch (error) {
                    middlewareError = error;
                    break;
                }
            }

            // If middleware threw an error, handle it
            if (middlewareError) {
                const status = middlewareError.status || 500;
                const message = middlewareError.message || 'Middleware Error';

                this.sendResponse(res, status, {
                    error: status === 500 ? 'Internal Server Error' : message,
                    message: process.env.NODE_ENV === 'development' ? message : undefined
                });
                return;
            }

            // 2. Find route handler
            const handler = this.routes[request.method][request.path]
                || this.routes[request.method]['*']
                || this.notFoundHandler;

            // 3. Execute handler (pass res for route-specific middlewares)
            const result = await handler(request, res);

            // 4. Send response (only if not already sent by middleware)
            if (!res.headersSent) {
                this.sendResponse(res, result.status || 200, result.data, result.headers);
            }

        } catch (error) {
            console.error('Request processing error:', error);
            this.sendResponse(res, 500, {
                error: 'Internal Server Error',
                message: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    sendResponse(res, statusCode, data, customHeaders = {}) {
        const headers = {
            'Content-Type': 'application/json',
            'X-Powered-By': 'Ecommerce API',
            ...customHeaders
        };

        res.writeHead(statusCode, headers);
        res.end(JSON.stringify(data));
    }

    notFoundHandler(request, res) {
        return {
            status: 404,
            data: { error: 'Not Found' }
        };
    }

    start() {
        const server = http.createServer(this.handleRequest.bind(this));

        // Graceful shutdown
        const gracefulShutdown = () => {
            console.log('Shutting down gracefully...');

            server.close(() => {
                console.log('Server closed');
                process.exit(0);
            });

            // Force shutdown after 10 seconds
            setTimeout(() => {
                console.error('Forcing shutdown');
                process.exit(1);
            }, 10000);
        };

        process.on('SIGTERM', gracefulShutdown);
        process.on('SIGINT', gracefulShutdown);

        server.listen(this.config.port, () => {
            console.log(`Server running on port ${this.config.port}`);
        });
    }
}

export default HTTPServer;