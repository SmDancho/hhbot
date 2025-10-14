import { Application } from './app/Application';

async function bootstrap(): Promise<void> {
	const app = new Application();
	await app.init();
}

bootstrap().catch((error) => {
	console.error('Failed to bootstrap application:', error);
	process.exit(1);
});


