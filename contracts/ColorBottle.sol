// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";

contract ColorBottle is ERC1155 {
    uint256 public immutable MAX_DEADLINE;
    
    uint256 public constant SILVER_TOKEN = 0;
    uint256 public constant GOLD_TOKEN = 1;
    
    enum RewardType { SILVER, GOLD }
    
    struct Game {
        uint256 startTime;
        bool completed;
        RewardType reward;
    }
    
    mapping(address => Game) public games;
    
    event GameCompleted(address indexed player, RewardType reward);
    
    constructor(uint256 _maxDeadline) ERC1155("https://api.colorbottlegame.com/metadata/{id}.json") {
        MAX_DEADLINE = _maxDeadline;
    }
    
    function startGame() external {
        require(games[msg.sender].startTime == 0, "Game already started");
        games[msg.sender].startTime = block.timestamp;
    }
    
    function completeGame() external {
        Game storage game = games[msg.sender];
        require(game.startTime > 0, "Game not started");
        require(!game.completed, "Game already completed");
        require(block.timestamp <= game.startTime + MAX_DEADLINE, "Deadline exceeded");
        
        uint256 duration = block.timestamp - game.startTime;
        game.reward = duration <= MAX_DEADLINE / 2 ? RewardType.GOLD : RewardType.SILVER;
        game.completed = true;
        
        uint256 tokenId = game.reward == RewardType.GOLD ? GOLD_TOKEN : SILVER_TOKEN;
        _mint(msg.sender, tokenId, 1, "");
        
        emit GameCompleted(msg.sender, game.reward);
    }
}
