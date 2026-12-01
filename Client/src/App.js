import './App.css';
import RouteHandler from './Components/RouteHandler/index';
import { ThemeProvider } from './Components/Theme/ThemeContext';
import './design-system.css';

function App() {
  return (
    <ThemeProvider>
      <RouteHandler />
    </ThemeProvider>
  );
}

export default App;
