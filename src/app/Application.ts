import { TelegramBot } from '../bot/TelegramBot';
import { ConfigService } from '../config/ConfigService';
import { LoggerService } from '../services/LoggerService';
import { CommandRegistry } from '../commands/CommandRegistry';
import { HelpCommand } from '../commands/HelpCommand';
import { StartCommand } from '../commands/StartCommand';
import { AuthCommand } from '../commands/AuthCommand';
import { OAuthService } from '../services/OAuthService';
import { CallbackServer } from '../server/CallbackServer';
import { HhApiService } from '../services/HhApiService';
import { ResumesCommand } from '../commands/ResumesCommand';
import { VacancyService } from '../services/VacancyService';
import { VacancyCommand } from '../commands/VacancyCommand';

export class Application {
	private readonly configService: ConfigService;
	private readonly logger: LoggerService;
	private readonly commandRegistry: CommandRegistry;
	private readonly bot: TelegramBot;
	private readonly oauth: OAuthService;
	private readonly hhApi: HhApiService;
	private readonly vacancyService: VacancyService;
	private readonly resumesCommand: ResumesCommand;
	private callbackServer?: CallbackServer;

	constructor() {
		this.configService = new ConfigService();
		this.logger = new LoggerService();
		this.commandRegistry = new CommandRegistry(this.logger);
		this.bot = new TelegramBot(
			this.configService,
			this.logger,
			this.commandRegistry,
		);
		this.oauth = new OAuthService(this.configService, this.logger);
		this.hhApi = new HhApiService(this.configService, this.logger);
		this.vacancyService = new VacancyService(this.configService, this.logger);
		this.resumesCommand = new ResumesCommand(this.logger, this.oauth, this.hhApi);
	}

	public async init(): Promise<void> {
		this.registerCommands();
		this.startCallbackServer();
		await this.bot.launch();
		this.logger.info('Application started');
	}

	private registerCommands(): void {
		this.commandRegistry.register(new StartCommand(this.logger));
		this.commandRegistry.register(new HelpCommand(this.logger));
		this.commandRegistry.register(new AuthCommand(this.logger, this.oauth));
		this.commandRegistry.register(this.resumesCommand);
		this.commandRegistry.register(new VacancyCommand(this.logger, this.oauth, this.vacancyService, this.resumesCommand));
	}

	private startCallbackServer(): void {
		const redirectUrl = this.configService.getHhRedirectUri();
		const url = new URL(redirectUrl);
		const port = Number(url.port || '80');
		this.callbackServer = new CallbackServer(
			port,
			this.logger,
			this.oauth,
			this.bot.getTelegraf(),
			this.hhApi,
			this.configService
		);
		this.callbackServer.start();
	}
}


