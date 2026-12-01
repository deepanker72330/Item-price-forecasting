import React, { useEffect } from 'react';
import { Switch, Route, Redirect, useHistory } from 'react-router-dom'
import { message } from 'antd';
import PrePage from '../PredictionPage/index';
import Login from "../LogIn/Login";
import Signup from "../SignUp/SignUp"
import ForgotPassword from "../LogIn/ForgotPassword";
import MainPage from '../MainPage/index';

const index = () => {
    const history = useHistory();

    useEffect(() => {
        const handleExpiredSession = () => {
            message.info('Your session expired. Please sign in again.');
            history.replace('/login');
        };

        window.addEventListener('auth:session-expired', handleExpiredSession);
        return () => window.removeEventListener('auth:session-expired', handleExpiredSession);
    }, [history]);

    return (
        <Switch>
            <Route path='/predict' exact component={PrePage}/>
            <Route path="/" exact component={MainPage} />
            <Route path="/Login" component={Login}/>
            <Route path="/Signup" component={Signup}/>
            <Route path="/forgot-password" component={ForgotPassword}/>
            <Route path="*" render={()=>{return(<Redirect push to='/login'/>)}}/>
        </Switch>
    );
}

export default index;
