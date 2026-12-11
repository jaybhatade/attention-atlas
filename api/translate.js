const {translate} = require('../lib/inference');
module.exports = (req, res) => {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({error: 'Use GET.'});
  }
  try {
    return res.status(200).json(translate(req.query.text));
  } catch (error) {
    return res.status(400).json({error: error.message});
  }
};
