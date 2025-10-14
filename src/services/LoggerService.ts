export interface ILoggerService {
	info(message: string): void;
	warn(message: string): void;
	error(message: string, error?: unknown): void;
	debug(message: string): void;
}

export class LoggerService implements ILoggerService {
	public info(message: string): void {
		console.log(`[INFO] ${new Date().toISOString()} ${message}`);
	}

	public warn(message: string): void {
		console.warn(`[WARN] ${new Date().toISOString()} ${message}`);
	}

	public error(message: string, error?: unknown): void {
		console.error(`[ERROR] ${new Date().toISOString()} ${message}`, error ?? '');
	}

	public debug(message: string): void {
		if (process.env.NODE_ENV !== 'production') {
			console.debug(`[DEBUG] ${new Date().toISOString()} ${message}`);
		}
	}
}


