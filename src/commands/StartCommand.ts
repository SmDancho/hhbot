import { Telegraf, Context, Markup } from 'telegraf';
import { ICommand } from './ICommand';
import { ILoggerService } from '../services/LoggerService';

export class StartCommand implements ICommand {
	constructor(private readonly logger: ILoggerService) {}

	public name(): string {
		return 'start';
	}

	public description(): string {
		return 'Start interacting with the bot';
	}

	public apply(bot: Telegraf<Context>): void {
		bot.start(async (ctx) => {
			this.logger.info(`Received /start from @${ctx.from?.username ?? 'unknown'}`);

			const welcomeText = `🎉 *Welcome to HH.ru Job Bot!*\n\n` +
				`I'll help you find and apply to jobs on HeadHunter.ru automatically.\n\n` +
				`🚀 *Quick Start:*\n` +
				`1. Authenticate with HH.ru\n` +
				`2. Select your resume\n` +
				`3. Search and apply to jobs\n\n` +
				`Click the button below to see all commands!`;

			const startButton = Markup.inlineKeyboard([
				[Markup.button.callback('📋 Show Commands Menu', 'show_menu')]
			]);

			await ctx.reply(welcomeText, {
				parse_mode: 'Markdown',
				...startButton
			});
		});

		// Handle menu button from start command
		bot.action('show_menu', async (ctx) => {
			await ctx.answerCbQuery();

			const menuText = `🤖 *HH.ru Job Bot - Command Menu*\n\n` +
				`📋 *Available Commands:*\n\n` +
				`🔐 */auth* - Authenticate with HH.ru\n` +
				`📄 */resumes* - List your resumes and select one\n` +
				`🔍 */search* - Search for vacancies (interactive)\n` +
				`⚙️ */filters* - Show search filter information\n` +
				`❓ */help* - Show this command menu\n` +
				`🚀 */start* - Start the bot\n\n` +
				`📝 *How to use:*\n` +
				`1. Use /auth to authenticate with HH.ru\n` +
				`2. Use /resumes to select your resume\n` +
				`3. Use /search to find and apply to jobs\n\n` +
				`💡 *How to search:*\n` +
				`1. Use /search command\n` +
				`2. Enter job title when asked\n` +
				`3. Apply to found vacancies`;

			const menuButtons = Markup.inlineKeyboard([
				[Markup.button.callback('🔐 Authenticate', 'cmd_auth')],
				[Markup.button.callback('📄 My Resumes', 'cmd_resumes')],
				[Markup.button.callback('🔍 Search Jobs', 'cmd_search')],
				[Markup.button.callback('⚙️ Filters Info', 'cmd_filters')]
			]);

			await ctx.reply(menuText, {
				parse_mode: 'Markdown',
				...menuButtons
			});
		});
	}
}


