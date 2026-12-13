import { installerResponse } from '@/lib/installer-route';

export const dynamic = 'force-dynamic';

/** curl -fsSL https://<site>/install.sh | bash */
export const GET = (req: Request) => installerResponse(req, 'mac');
