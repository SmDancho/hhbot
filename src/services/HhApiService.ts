import axios from 'axios';
import type { ILoggerService } from './LoggerService';
import type { IConfigService } from '../config/ConfigService';

export interface HhResumeItem {
	id: string;
	title: string;
	url?: string | undefined;
}

export class HhApiService {
	private readonly baseUrl: string = 'https://api.hh.ru';

	constructor(
		private readonly config: IConfigService,
		private readonly logger: ILoggerService,
	) {}

	public async fetchMyResumes(accessToken: string): Promise<HhResumeItem[]> {
		try {
			const response = await axios.get(`${this.baseUrl}/resumes/mine`, {
				headers: {
					Authorization: `Bearer ${accessToken}`,
					Accept: 'application/json',
					'User-Agent': this.config.getHhUserAgent(),
				},
			});
			const data = response.data as { items?: Array<{ id: string; title?: string; alternate_url?: string }> };
			const items = data.items ?? [];
			return items.map((i) => ({ id: i.id, title: i.title ?? i.id, url: i.alternate_url }));
		} catch (error) {
			this.logger.error('Failed to fetch resumes from HH API', error);
			return [];
		}
	}
}


