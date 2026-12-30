import {requireStaff} from '@/lib/server/crm/auth';
import VinCheck from '@/components/crm/VinCheck';
export default async function VinPage(){await requireStaff();return <VinCheck/>;}
