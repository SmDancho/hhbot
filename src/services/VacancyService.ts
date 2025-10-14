import axios from 'axios';
import type { ILoggerService } from './LoggerService';
import type { IConfigService } from '../config/ConfigService';

export interface VacancyFilters {
	text?: string;
	area?: string | undefined; // city ID
	salary?: number;
	currency?: string;
	experience?: string; // noExperience, between1And3, between3And6, moreThan6
	employment?: string; // full, part, project, volunteer, probation
	schedule?: string; // fullDay, shift, flexible, remote, flyInFlyOut
	order_by?: string; // publication_time, salary_desc, salary_asc, relevance
	per_page?: number;
	page?: number;
	excluded_text?: string
}

export interface VacancyItem {
	id: string;
	name: string;
	url: string;
	salary?: {
		from?: number;
		to?: number;
		currency: string;
		gross: boolean;
	};
	employer: {
		name: string;
		url?: string;
	};
	area: {
		name: string;
	};
	experience: {
		name: string;
	};
	employment: {
		name: string;
	};
	schedule: {
		name: string;
	};
	published_at: string;
}

export interface VacancySearchResult {
	items: VacancyItem[];
	found: number;
	pages: number;
	page: number;
	per_page: number;
}

export class VacancyService {
	private readonly baseUrl: string = 'https://api.hh.ru';

	constructor(
		private readonly config: IConfigService,
		private readonly logger: ILoggerService,
	) {}

	public async searchVacancies(filters: VacancyFilters): Promise<VacancySearchResult> {
		try {
			const params = new URLSearchParams();

			if (filters.text) params.append('text', filters.text);
			if (filters.area) params.append('area', filters.area);
			if (filters.salary) params.append('salary', filters.salary.toString());
			if (filters.per_page) params.append('per_page', filters.per_page.toString());
			if (filters.page) params.append('page', filters.page.toString());
			if(filters.excluded_text) params.append('excluded_text', filters.excluded_text)

			const response = await axios.get(`${this.baseUrl}/vacancies?${params.toString()}`, {
				headers: {
					Accept: 'application/json',
					'User-Agent': this.config.getHhUserAgent(),
				},
			});

			return response.data as VacancySearchResult;
		} catch (error) {
			this.logger.error('Failed to search vacancies', error);
			return { items: [], found: 0, pages: 0, page: 0, per_page: 0 };
		}
	}

	public async applyToVacancy(vacancyId: string, resumeId: string, accessToken: string): Promise<boolean> {
		try {
			this.logger.info(`Applying to vacancy ${vacancyId} with resume ${resumeId}`);

			const message = [
				'Меня зовут Данил, и я хочу присоединиться к вашей команде в качестве backend разработчика.',
				'',
				'Разрабатывал и оптимизировал прокси, разрабатывал Rest Api. Интегрировал внешние сервисы (офд, телефония). Работал с облачными хранилищами данных. Разрабатывал авторизацию jwt, oauth. Был опыт разработки свежих проектов почти с нуля, где проектировал архитектуру модулей, таблиц базы данных и связи. Был опыт разработки клиентской части — делал личный кабинет пользователя и админку.',
				'',
				'Я открыт к новым вызовам и стремлюсь к профессиональному росту. Буду рад обсудить, как мои навыки и опыт могут принести пользу вашей команде.',
				'',
				'С уважением,',
				'Данил Т.',
				'Telegram: https://t.me/jedyDev'
			].join('\n');

			const formData = new URLSearchParams({
				resume_id: resumeId,
				vacancy_id: vacancyId,
				message,
			});

			this.logger.info(`Form data: ${formData.toString()}`);

			await axios.post(
				`${this.baseUrl}/negotiations`,
				formData.toString(),
				{
					headers: {
						Authorization: `Bearer ${accessToken}`,
						'Content-Type': 'application/x-www-form-urlencoded',
						Accept: 'application/json',
						'HH-User-Agent': this.config.getHhUserAgent(),
					},
				}
			);
			this.logger.info(`Applied success to vacancy ${vacancyId} with resume ${resumeId}`);

			return true;
		} catch (error) {
			this.logger.error(`Failed to apply to vacancy ${vacancyId}`, error);
			throw new Error(`Failed to apply to vacancy ${vacancyId}`);
		}
	}

	public formatVacancyForDisplay(vacancy: VacancyItem): string {
		const salary = vacancy.salary
			? `${vacancy.salary.from || 'от'} - ${vacancy.salary.to || 'до'} ${vacancy.salary.currency}`
			: 'Зарплата не указана';

		return `🏢 ${vacancy.employer.name}
💼 ${vacancy.name}
💰 ${salary}
📍 ${vacancy.area.name}
⏰ ${vacancy.experience.name}
📅 ${vacancy.employment.name} • ${vacancy.schedule.name}
🔗 ${vacancy.url}`;
	}
}
