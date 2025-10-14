import dotenv from 'dotenv';

export interface IConfigService {
	getBotToken(): string;
	getHhClientId(): string;
	getHhClientSecret(): string;
	getHhRedirectUri(): string;
	getHhUserAgent(): string;
	//getHhScope(): string | undefined;
}

export class ConfigService implements IConfigService {
	private readonly env: NodeJS.ProcessEnv;

	constructor() {
		dotenv.config();
		this.env = process.env;
	}

	public getBotToken(): string {
		const token = this.env.BOT_TOKEN;
		if (!token) {
			throw new Error('BOT_TOKEN is not set in environment variables');
		}
		return token;
	}

	public getHhClientId(): string {
		const v = this.env.HH_CLIENT_ID;
		if (!v) throw new Error('HH_CLIENT_ID is not set');
		return v;
	}

	public getHhClientSecret(): string {
		const v = this.env.HH_CLIENT_SECRET;
		if (!v) throw new Error('HH_CLIENT_SECRET is not set');
		return v;
	}

	public getHhRedirectUri(): string {
		const v = this.env.HH_REDIRECT_URI || 'http://localhost:80';
		if (!v) throw new Error('HH_REDIRECT_URI is not set');
		return v;
	}

	public getHhUserAgent(): string {
		return this.env.HH_USER_AGENT ?? 'hhbot/1.0 (bot)';
	}

	// public getHhScope(): string | undefined {
	// 	return this.env.HH_SCOPE;
	// }
}


