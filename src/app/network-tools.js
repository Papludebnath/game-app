import NetworkToolScreen from '../screens/NetworkToolScreen';
import { useDarkMatterPoints } from '../game/darkMatterPoints';

export default function NetworkToolsRoute() {
  const { count } = useDarkMatterPoints();
  return <NetworkToolScreen visible darkMatterCount={count} />;
}
