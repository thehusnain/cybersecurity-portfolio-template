import {PortfolioContent} from '@/components/portfolio/PortfolioContent';
import { Portfolio } from '@/components/portfolio/portfolio';

import { SplashEntry } from '@/components/portfolio/SplashEntry';

export default function Home() {
  return <PortfolioContent><SplashEntry><Portfolio /></SplashEntry></PortfolioContent>;
}
