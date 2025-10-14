declare namespace NodeJS {
	interface ProcessEnv {
		BOT_TOKEN?: string;
		NODE_ENV?: 'development' | 'production' | 'test';
		HH_CLIENT_ID?: string;
		HH_CLIENT_SECRET?: string;
		HH_REDIRECT_URI?: string;
		HH_USER_AGENT?: string;
		HH_SCOPE?: string;
	}
}


