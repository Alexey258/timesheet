import { createBrowserRouter } from 'react-router-dom';
import SeriesList from '../pages/SeriesList';
import AppLayout from './AppLayout';
import TodayPage from '../pages/TodayPage';
import CalendarPage from '../pages/CalendarPage';
import WeekPage from '../pages/WeekPage';
import MonthPage from '../pages/MonthPage';
import YearPage from '../pages/YearPage';
import PomodoroPage from '../pages/PomodoroPage';
import StatsPage from '../pages/StatsPage';
import SettingsPage from '../pages/SettingsPage';
import HelpPage from '../pages/HelpPage';

export const router = createBrowserRouter([
    {
        path: '/',
        element: <AppLayout />,
        children: [
            { index: true, element: <TodayPage /> },
            { path: 'calendar', element: <CalendarPage /> },
            { path: 'week', element: <WeekPage /> },
            { path: 'month', element: <MonthPage /> },
            { path: 'year', element: <YearPage /> },
            { path: 'pomodoro', element: <PomodoroPage /> },
            { path: 'stats', element: <StatsPage /> },
            { path: 'settings', element: <SettingsPage /> },
            { path: 'help', element: <HelpPage /> },
            { path: 'series', element: <SeriesList /> }
        ],
    },
]);