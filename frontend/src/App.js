import React, { useState } from 'react'
import styled from "styled-components";
import { MainLayout } from './styles/Layout'
import Navigation from './Components/Navigation/Navigation'
import Dashboard from './Components/Dashboard/Dashboard';
import Incomes from './Components/Incomes/Incomes'
import Expenses from './Components/Expenses/Expenses';
import Transactions from './Components/Transactions/Transactions';
import AIInsights from './Components/AIInsights/AIInsights';
import Auth from './Components/Auth/Auth';
import Toast from './Components/Toast/Toast';
import { useGlobalContext } from './context/globalContext';

function App() {
  const [active, setActive] = useState(1)
  const { user, theme } = useGlobalContext()

  const displayData = () => {
    switch(active){
      case 1:
        return <Dashboard setActive={setActive} />
      case 2:
        return <Transactions />
      case 3:
        return <Incomes />
      case 4:
        return <Expenses />
      case 5:
        return <AIInsights />
      default:
        return <Dashboard setActive={setActive} />
    }
  }

  return (
    <AppStyled data-theme={theme} className="App">
      <Toast />
      {!user ? (
        <Auth />
      ) : (
        <MainLayout>
          <Navigation active={active} setActive={setActive} />
          <main>
            {displayData()}
          </main>
        </MainLayout>
      )}
    </AppStyled>
  );
}

const AppStyled = styled.div`
  height: 100vh;
  width: 100vw;
  background-color: var(--bg-app);
  color: var(--text-body);
  overflow: hidden;
  transition: background-color 0.2s ease;

  main {
    flex: 1;
    min-width: 0;
    height: 100vh;
    background: var(--bg-main-box);
    overflow-y: auto;
    overflow-x: hidden;
  }
`;

export default App;
