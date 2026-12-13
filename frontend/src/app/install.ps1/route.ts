import { installerResponse } from '@/lib/installer-route';

export const dynamic = 'force-dynamic';

/** irm https://<site>/install.ps1 | iex */
export const GET = (req: Request) => installerResponse(req, 'windows');
