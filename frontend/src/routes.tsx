import type { RouteObject } from "react-router";
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import Timeline from "./pages/timeline/Timeline";
import Connection from "./pages/connections/Connection";
import PostDialog from "./components/posts/PostDialog";
import Profile from "./pages/profile/Profile";
import WatchlistPage from "./pages/watchlist/WatchlistPage";
import WatchGroup from "./pages/watchGroup/WatchGroup";
import SearchResults from "./pages/search/SearchResults";
import App from "./App";
import PageContainer from "./components/layout/PageContainer";
import FormContainer from "./components/layout/FormContainer";
import TmdbDetails from "./pages/tmdbDetails/TmdbPage";
import WatchGroupDetails from "./pages/watchGroupDetails/WatchGroupDetails";
import InviteUsersDialog from "./components/watchGroup/InviteUsersDialog";
import PreviousPageContext from "./features/generic/contexts/PreviousPageContext";

const routes: RouteObject[] = [
    {
        path: "/",
        element: <App />,
        children: [
            {
                element: <PageContainer />,
                children: [
                    {
                        element: <Timeline />,
                        path: "/",
                        children: [
                            {
                                path: "/posts/:postId",
                                element: <PostDialog />
                            }
                        ]
                    },
                    {
                        path: "/connections",
                        element: <Connection />
                    },
                    {
                        path: "/profile/:id",
                        element: <Profile />
                    },
                    {
                        path: "/profile/:id/watchlist",
                        element: <WatchlistPage />
                    },
                    {
                        path: "/watchlist",
                        element: <WatchlistPage />
                    },
                    {
                        path: "/watch-groups",
                        element: <WatchGroup />,
                        children: [
                            {
                                path: "/watch-groups/invite",
                                element: 
                                    <PreviousPageContext value={"/watch-groups"}>
                                        <InviteUsersDialog />
                                    </PreviousPageContext>
                                    
                            },
                        ]
                    },
                    {
                        path: "/watch-groups/:id",
                        element: <WatchGroupDetails />,
                        children: [
                            {
                                path: "/watch-groups/:id/invite",
                                element: <InviteUsersDialog />
                            }
                        ]
                    },
                    {
                        path: "/search/:filter",
                        element: <SearchResults />
                    },
                    {
                        path: "/media/:type/:id",
                        element: <TmdbDetails />
                    }
                ]
            },
            {
                element: <FormContainer />,
                children: [
                    {
                        path: "/login",
                        element: <Login />
                    },
                    {
                        path: "/register",
                        element: <Register />
                    }
                ]
            }
            
        ]
    }
]

export default routes