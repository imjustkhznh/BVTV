'use strict';

const express = require('express');
const { renderAdmin } = require('../controllers/adminPageController');

const router = express.Router();

router.get(['/admin', '/admin/*'], renderAdmin);

module.exports = router;
