import "./about.css"

function About() {
  return (
    <div className="about_page">
      <div className="about_header">
        <h1>About AREA</h1>
      </div>

      <div className="about_content">
        <h2>What is AREA?</h2>
        <p>
          AREA is a platform that allows you to **automate repetitive tasks** by
          connecting your favorite applications and services together.
          It works just like “If This Then That” — you can create custom
          workflows called <strong>Applets</strong> that trigger specific actions
          when certain conditions are met.
        </p>

        <h2>How does it work?</h2>
        <p>
          Each Applet is based on a simple logic: <br />
          <strong>If something happens in one app (the trigger), then do something
          in another app (the action).</strong>
          <br /><br />
          For example:
        </p>
        <ul>
          <li>📅 If a new event is added to Google Calendar → send me a Discord message</li>
          <li>🌦️ If it’s going to rain tomorrow → post a notification on Telegram</li>
          <li>🛰️ If NASA publishes a new picture → update my phone wallpaper</li>
        </ul>

        <h2>Why use AREA?</h2>
        <p>
          AREA helps you **save time** and **increase productivity** by automating small
          but repetitive tasks.  
          Whether you use it for work or personal life, AREA connects your digital tools
          in smart ways — so you can focus on what really matters.
        </p>

        <h2>Who is it for?</h2>
        <p>
          AREA is designed for <strong>everyone</strong> — from developers and small
          businesses to everyday users.  
          You don’t need to write code: our visual interface lets you build automations
          in just a few clicks.
        </p>
      </div>
    </div>
  )
}

export default About
