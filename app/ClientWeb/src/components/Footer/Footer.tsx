import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import './Footer.css'

function Footer() {
    return (
      <div className='root'>
        <motion.div className='links_bar'>
          <motion.a
            className="download_apk_link"
            href="/build/app-release.apk"
            download
            style={{ color: '#fff', marginTop: '10px', display: 'inline-block' }}
          >
            Download our Mobile App
          </motion.a>
          <motion.div className="links_sections">
            <motion.div className="links_section">
              <h2>Home</h2>
                <nav className="nav">
                  <ul>
                    <li><Link className="linkslink" to="/">Home</Link></li>
                  </ul>
                </nav>
            </motion.div>
            <motion.div className="links_section">
              <h2>Services</h2>
                <nav className="nav">
                  <ul>
                    <li><Link className="linkslink" to="/services">Services</Link></li>
                  </ul>
                </nav>
            </motion.div>
            <motion.div className="links_section">
              <h2>About</h2>
                <nav className="nav">
                  <ul>
                    <li><Link className="linkslink" to="/about">Who are we ?</Link></li>
                  </ul>
                </nav>
            </motion.div>
          </motion.div>
        </motion.div>
        <motion.div className="rights_bar">
          <motion.p className='text_rights'> AREA © 2025 All rights reserved</motion.p>
        </motion.div>
      </div>
    )
}

export default Footer