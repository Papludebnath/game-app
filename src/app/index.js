import GameScreen from '../screens/GameScreen';
import { useDarkMatterPoints } from '../game/darkMatterPoints';

export default function DashboardScreen() {
  const { collect } = useDarkMatterPoints();
  return <GameScreen visible onDarkMatterCollected={collect} />;
}
