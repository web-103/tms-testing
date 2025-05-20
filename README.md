# MEV Bot - Server

---

## Requirements

For development, you will only need Node.js and a node global package, Yarn, installed in your environement.

## Versions

Node: 20+
npm: 10.8.2

### Node

- #### Node installation on Windows

  Just go on [official Node.js website](https://nodejs.org/) and download the installer.
  Also, be sure to have `git` available in your PATH, `npm` might need it (You can find git [here](https://git-scm.com/)).

- #### Node installation on Ubuntu

  You can install nodejs and npm easily with apt install, just run the following commands.

      $ sudo apt install nodejs
      $ sudo apt install npm

- #### Other Operating Systems
  You can find more information about the installation on the [official Node.js website](https://nodejs.org/) and the [official NPM website](https://npmjs.org/).

If the installation was successful, you should be able to run the following command.

    $ node --version
    $ npm --version

If you need to update `npm`, you can make it using `npm`! Cool right? After running the following command, just open again the command line and be happy.

    $ npm install npm -g

## Install

    $ git clone https://git.moontechnolabs.com/bharat/tas-one-backend.git
    $ cd tas-one-backend
    $ npm install

## Learn More

Create a copy of `.env.example` file with name `.env` and then edit it with your settings. You will need:

- Set Application variables;
- Set Database variables;

## For Database migrations

    $ npx sequelize-cli db:migrate

- Above command is used to run migrations and import all the tables into the database for configuring it into the .env file

## For Database seeding

    $ npx sequelize-cli db:seed:all

- Above command is used to run the seed file and import all the pre-requisite values into the database.

## Running the project

    $ npx nodemon
