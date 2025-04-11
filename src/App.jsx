import { useState } from 'react'
import { BrowserRouter, Route, Routes } from "react-router-dom";
import './App.css'
import RegisterPageComponent from '../components/RegisterComponent/RegisterPageComponent';
import LoginPageComponent from '../components/LoginComponent/LoginPageComponent';
import 'bootstrap/dist/css/bootstrap.min.css';
import '@fortawesome/fontawesome-free/css/all.min.css';
import './i18n';
import LanguageSelector from '../common/LanguageSelector';
import HomeComponent from '../components/HomeComponent/HomeComponent';
import LogoutPageComponent from '../components/LogoutComponent/LogoutComponent';

function App() {

  return (
    <>       
       <BrowserRouter>
        <Routes>
          {/* <Route path="/" element={<IndexPage />}></Route> */}
          <Route path="/login" element={<LoginPageComponent />}></Route> 
          <Route path="/register" element={<RegisterPageComponent />}></Route>
          <Route path="/home" element={<HomeComponent />}></Route>     
          <Route path="/logout" element={<LogoutPageComponent />}></Route>         



          {/* <Route path="/detail/:id" element={<PokemonDetail />}></Route> */}        
        </Routes>
      </BrowserRouter>
    </>
  )
}

export default App
