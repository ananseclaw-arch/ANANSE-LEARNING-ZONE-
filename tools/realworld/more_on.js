// NODE_OPTIONS="--require <this file>" runs any of the test_gp_rw*.js suites with the house, the showroom and the motorbikes switched on, as in the game (job 1224-2139)
const p=require("path"),d=[process.cwd()+"/assets/realworld",p.join(__dirname,"../../assets/realworld")].find(q=>require("fs").existsSync(q+"/rw_more_sim.js"));
const R=require(d+"/rw_sim.js"),M=require(d+"/rw_more_sim.js");M.on(()=>1);const w=R.world;R.world=(m,o)=>w(m,Object.assign({lots:(m.districts||[]).some(q=>q.blds&&q.blds.length)},o));
